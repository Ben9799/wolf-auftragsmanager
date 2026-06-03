"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { addJob } from "@/lib/jobs";
import {
  Anfrage,
  AnfrageStatus,
  anfrageToJob,
  listAnfragen,
  setAnfrageStatus,
} from "@/lib/anfragen";

function statusLabel(s: AnfrageStatus) {
  switch (s) {
    case "new":
      return "Neu";
    case "converted":
      return "Auftrag angelegt";
    case "dismissed":
      return "Verworfen";
  }
}

function formatDateTime(iso: string) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("de-DE");
}

export default function AnfragenPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [anfragen, setAnfragen] = useState<Anfrage[]>([]);
  const [filter, setFilter] = useState<AnfrageStatus | "alle">("new");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setAnfragen(await listAnfragen());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Fehler beim Laden");
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const filtered = useMemo(() => {
    if (filter === "alle") return anfragen;
    return anfragen.filter((a) => a.status === filter);
  }, [anfragen, filter]);

  const newCount = useMemo(() => anfragen.filter((a) => a.status === "new").length, [anfragen]);

  async function convert(a: Anfrage) {
    const uid = user?.uid;
    if (!uid) {
      alert("A bejelentkezés megszakadt. Kérlek lépj be újra.");
      return;
    }
    setBusyId(a.id);
    try {
      await addJob(uid, anfrageToJob(a));
      await setAnfrageStatus(a.id, "converted");
      await reload();
      if (confirm("Auftrag angelegt. Zum Dashboard wechseln?")) router.push("/app");
    } catch (e) {
      alert(e instanceof Error ? e.message : "Fehler");
    } finally {
      setBusyId(null);
    }
  }

  async function dismiss(a: Anfrage) {
    setBusyId(a.id);
    try {
      await setAnfrageStatus(a.id, "dismissed");
      await reload();
    } finally {
      setBusyId(null);
    }
  }

  async function restore(a: Anfrage) {
    setBusyId(a.id);
    try {
      await setAnfrageStatus(a.id, "new");
      await reload();
    } finally {
      setBusyId(null);
    }
  }

  if (loading) return <div>Betöltés…</div>;
  if (!user)
    return (
      <div>
        Nem vagy belépve. <Link href="/login">Belépés</Link>
      </div>
    );

  return (
    <main style={{ display: "grid", gap: 12 }}>
      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <Link href="/app">← Dashboard</Link>
        <h1 style={{ margin: 0 }}>Anfragen</h1>
        {newCount > 0 ? (
          <span
            style={{
              background: "#16a34a",
              color: "white",
              borderRadius: 999,
              padding: "2px 10px",
              fontSize: 13,
            }}
          >
            {newCount} neu
          </span>
        ) : null}
        <button onClick={reload} style={{ marginLeft: "auto" }}>
          Aktualisieren
        </button>
      </div>

      {error ? (
        <div style={{ color: "#b91c1c" }}>
          {error} — läuft der Watcher und existiert die Datei store/anfragen.json?
        </div>
      ) : null}

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <span style={{ opacity: 0.7 }}>Filter:</span>
        {(["new", "converted", "dismissed", "alle"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            style={{
              border: "1px solid #ddd",
              padding: "6px 10px",
              borderRadius: 999,
              background: f === filter ? "#4f46e5" : "white",
              color: f === filter ? "white" : "black",
              cursor: "pointer",
            }}
          >
            {f === "alle" ? "Alle" : statusLabel(f)}
          </button>
        ))}
      </div>

      <div style={{ border: "1px solid #e5e7eb", borderRadius: 12, overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead style={{ background: "#f9fafb" }}>
            <tr>
              <th style={{ textAlign: "left", padding: 8 }}>Eingang</th>
              <th style={{ textAlign: "left", padding: 8 }}>Kunde</th>
              <th style={{ textAlign: "left", padding: 8 }}>Anfrage</th>
              <th style={{ textAlign: "right", padding: 8 }}>Richtpreis</th>
              <th style={{ textAlign: "left", padding: 8 }}>Aktion</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ padding: 10, opacity: 0.7 }}>
                  Keine Anfragen in dieser Ansicht.
                </td>
              </tr>
            ) : (
              filtered.map((a) => (
                <tr key={a.id} style={{ borderTop: "1px solid #eee" }}>
                  <td style={{ padding: 8, whiteSpace: "nowrap" }}>
                    {formatDateTime(a.receivedAt)}
                    <div style={{ opacity: 0.7 }}>{statusLabel(a.status)}</div>
                  </td>
                  <td style={{ padding: 8 }}>
                    <strong>{a.name || a.firma || "—"}</strong>
                    {a.firma && a.firma !== a.name ? (
                      <div style={{ opacity: 0.7 }}>{a.firma}</div>
                    ) : null}
                    {a.email ? <div style={{ opacity: 0.7 }}>{a.email}</div> : null}
                    {a.telefon && a.telefon !== "–" ? (
                      <div style={{ opacity: 0.7 }}>{a.telefon}</div>
                    ) : null}
                  </td>
                  <td style={{ padding: 8 }}>
                    <div style={{ whiteSpace: "pre-wrap" }}>{a.subject}</div>
                    {a.material && a.material !== "–" ? (
                      <div style={{ opacity: 0.7 }}>
                        {a.material}
                        {a.stueckzahl && a.stueckzahl !== "–" ? ` · ${a.stueckzahl} Stk.` : ""}
                      </div>
                    ) : null}
                    {a.nachricht && a.nachricht !== "–" ? (
                      <div style={{ opacity: 0.7, marginTop: 4, whiteSpace: "pre-wrap" }}>
                        {a.nachricht}
                      </div>
                    ) : null}
                    {(a.vorschau && /^https?:/i.test(a.vorschau)) ||
                    (a.svg && /^https?:/i.test(a.svg)) ? (
                      <div style={{ marginTop: 4, display: "flex", gap: 10 }}>
                        {a.vorschau && /^https?:/i.test(a.vorschau) ? (
                          <a href={a.vorschau} target="_blank" rel="noreferrer">
                            Vorschau
                          </a>
                        ) : null}
                        {a.svg && /^https?:/i.test(a.svg) ? (
                          <a href={a.svg} target="_blank" rel="noreferrer">
                            SVG
                          </a>
                        ) : null}
                      </div>
                    ) : null}
                  </td>
                  <td style={{ padding: 8, textAlign: "right", whiteSpace: "nowrap" }}>
                    {a.richtpreis || "—"}
                  </td>
                  <td style={{ padding: 8, whiteSpace: "nowrap" }}>
                    {a.status !== "converted" ? (
                      <button
                        disabled={busyId === a.id}
                        onClick={() => convert(a)}
                        style={{
                          background: "#4f46e5",
                          color: "white",
                          border: "none",
                          borderRadius: 999,
                          padding: "6px 10px",
                          cursor: "pointer",
                          marginRight: 6,
                        }}
                      >
                        {busyId === a.id ? "…" : "Auftrag anlegen"}
                      </button>
                    ) : null}
                    {a.status === "new" ? (
                      <button
                        disabled={busyId === a.id}
                        onClick={() => dismiss(a)}
                        style={{
                          background: "#fee2e2",
                          color: "#b91c1c",
                          border: "none",
                          borderRadius: 999,
                          padding: "6px 10px",
                          cursor: "pointer",
                        }}
                      >
                        Verwerfen
                      </button>
                    ) : null}
                    {a.status === "dismissed" ? (
                      <button
                        disabled={busyId === a.id}
                        onClick={() => restore(a)}
                        style={{
                          border: "1px solid #ddd",
                          borderRadius: 999,
                          padding: "6px 10px",
                          cursor: "pointer",
                        }}
                      >
                        Zurück zu Neu
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div style={{ opacity: 0.7 }}>Angezeigt: {filtered.length}</div>
    </main>
  );
}
