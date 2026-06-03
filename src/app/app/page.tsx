"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/lib/auth";
import { deleteJob, listJobs, updateJobStatus } from "@/lib/jobs";
import { Job, JobStatus } from "@/lib/types";

function statusLabel(s: JobStatus) {
  switch (s) {
    case "offen":
      return "Offen";
    case "in_arbeit":
      return "In Arbeit";
    case "fertig":
      return "Fertig";
    case "abgegeben":
      return "Abgegeben";
  }
}

function formatDate(iso: string) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("de-DE");
}

export default function Dashboard() {
  const { user, loading, logout } = useAuth();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [filter, setFilter] = useState<JobStatus | "alle">("alle");
  const [busyId, setBusyId] = useState<string | null>(null);

  async function reload() {
    const uid = user?.uid;
    if (!uid) return;
    const data = await listJobs(uid);
    setJobs(data);
  }

  useEffect(() => {
    reload();
  }, [user]);

  const filtered = useMemo(() => {
    let arr = [...jobs];
    if (filter !== "alle") arr = arr.filter((j) => j.status === filter);
    arr.sort((a, b) =>
      (a.dueDate || "9999-12-31").localeCompare(b.dueDate || "9999-12-31")
    );
    return arr;
  }, [jobs, filter]);

  const summary = useMemo(() => {
    const total = filtered.reduce((s, j) => s + (j.priceTotal || 0), 0);
    const open = filtered.reduce(
      (s, j) => s + Math.max((j.priceTotal || 0) - (j.pricePaid || 0), 0),
      0
    );
    return { total, open };
  }, [filtered]);

  if (loading) return <div>Betöltés…</div>;
  if (!user) return (
    <div>
      Nem vagy belépve. <Link href="/login">Belépés</Link>
    </div>
  );

  return (
    <main style={{ display: "grid", gap: 12 }}>
      <h1>Dashboard</h1>
      <p>Szia, {user.displayName ?? user.email}!</p>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <Link href="/app/new">
          <button>+ Új feladat</button>
        </Link>
        <Link href="/app/anfragen">
          <button>Anfragen</button>
        </Link>
        <button onClick={() => window.print()}>Tagesliste drucken / PDF</button>
        <button onClick={logout}>Kilépés</button>
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <span style={{ opacity: 0.7 }}>Filter:</span>
        {(["alle", "offen", "in_arbeit", "fertig", "abgegeben"] as const).map((f) => (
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
              <th style={{ textAlign: "left", padding: 8 }}>Kunde</th>
              <th style={{ textAlign: "left", padding: 8 }}>Auftrag</th>
              <th style={{ textAlign: "left", padding: 8 }}>Fällig</th>
              <th style={{ textAlign: "left", padding: 8 }}>Status</th>
              <th style={{ textAlign: "right", padding: 8 }}>Preis / offen</th>
              <th style={{ textAlign: "left", padding: 8 }}>Aktion</th>
            </tr>
          </thead>

          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ padding: 10, opacity: 0.7 }}>
                  Keine Aufträge vorhanden.
                </td>
              </tr>
            ) : (
              filtered.map((job) => {
                const sum = job.priceTotal || 0;
                const paid = job.pricePaid || 0;
                const open = Math.max(sum - paid, 0);

                return (
                  <tr key={job.id} style={{ borderTop: "1px solid #eee" }}>
                    <td style={{ padding: 8 }}>
                      <strong>{job.customerName}</strong>
                      {job.customerContact ? (
                        <div style={{ opacity: 0.7 }}>{job.customerContact}</div>
                      ) : null}
                    </td>

                    <td style={{ padding: 8 }}>
                      <div style={{ whiteSpace: "pre-wrap" }}>{job.jobDescription}</div>
                      {job.notes ? (
                        <div style={{ opacity: 0.7, marginTop: 4, whiteSpace: "pre-wrap" }}>
                          Notiz: {job.notes}
                        </div>
                      ) : null}
                    </td>

                    <td style={{ padding: 8, whiteSpace: "nowrap" }}>
                      {job.dueDate ? (
                        formatDate(job.dueDate)
                      ) : (
                        <span style={{ opacity: 0.7 }}>kein Datum</span>
                      )}
                    </td>

                    <td style={{ padding: 8 }}>
                      <div style={{ marginBottom: 6 }}>{statusLabel(job.status)}</div>
                      <select
                        value={job.status}
                        disabled={busyId === job.id}
                        onChange={async (e) => {
                          const uid = user?.uid;
                          if (!uid) return;

                          setBusyId(job.id);
                          await updateJobStatus(uid, job.id, e.target.value as JobStatus);
                          await reload();
                          setBusyId(null);
                        }}
                      >
                        <option value="offen">Offen</option>
                        <option value="in_arbeit">In Arbeit</option>
                        <option value="fertig">Fertig</option>
                        <option value="abgegeben">Abgegeben</option>
                      </select>
                    </td>

                    <td style={{ padding: 8, textAlign: "right", whiteSpace: "nowrap" }}>
                      {sum ? sum.toLocaleString("de-DE", { style: "currency", currency: "EUR" }) : "-"}
                      <br />
                      <span style={{ opacity: 0.7 }}>
                        offen: {open.toLocaleString("de-DE", { style: "currency", currency: "EUR" })}
                      </span>
                    </td>

                    <td style={{ padding: 8 }}>
                      <button
                        disabled={busyId === job.id}
                        onClick={async () => {
                          const uid = user?.uid;
                          if (!uid) return;
                          if (!confirm("Diesen Auftrag wirklich löschen?")) return;

                          setBusyId(job.id);
                          await deleteJob(uid, job.id);
                          await reload();
                          setBusyId(null);
                        }}
                        style={{
                          background: "#fee2e2",
                          color: "#b91c1c",
                          border: "none",
                          borderRadius: 999,
                          padding: "6px 10px",
                          cursor: "pointer",
                        }}
                      >
                        Löschen
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div style={{ opacity: 0.7 }}>
        Angezeigte Aufträge: {filtered.length} · Gesamt:{" "}
        {summary.total.toLocaleString("de-DE", { style: "currency", currency: "EUR" })} · Offen:{" "}
        {summary.open.toLocaleString("de-DE", { style: "currency", currency: "EUR" })}
      </div>
    </main>
  );
}
