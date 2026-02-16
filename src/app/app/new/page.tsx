"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useAuth } from "@/lib/auth";
import { addJob } from "@/lib/jobs";
import { JobStatus } from "@/lib/types";

export default function NewJobPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const [customerName, setCustomerName] = useState("");
  const [customerContact, setCustomerContact] = useState("");
  const [dueDate, setDueDate] = useState(today);
  const [jobDescription, setJobDescription] = useState("");
  const [priceTotal, setPriceTotal] = useState("");
  const [pricePaid, setPricePaid] = useState("");
  const [status, setStatus] = useState<JobStatus>("offen");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  if (loading) return <div>Betöltés…</div>;
  if (!user) return <div>Nem vagy belépve. <Link href="/login">Belépés</Link></div>;

  async function onSave() {
    const name = customerName.trim();
    const desc = jobDescription.trim();
    if (!name && !desc) {
      alert("Bitte mindestens Kunde und eine kurze Beschreibung eintragen.");
      return;
    }

    // ✅ TS + runtime safety: user közben lehet null (auth refresh), ezért külön uid check
    const uid = user?.uid;
    if (!uid) {
      alert("A bejelentkezés megszakadt. Kérlek lépj be újra.");
      return;
    }

    setSaving(true);
    try {
      const total = parseFloat(priceTotal.replace(",", ".")) || 0;
      const paid = parseFloat(pricePaid.replace(",", ".")) || 0;

      await addJob(uid, {
        customerName: name,
        customerContact: customerContact.trim(),
        dueDate,
        jobDescription: desc,
        priceTotal: total,
        pricePaid: paid,
        status,
        notes: notes.trim(),
        createdAt: new Date().toISOString(),
      });

      router.push("/app");
    } finally {
      setSaving(false);
    }
  }

  function resetForm() {
    setCustomerName("");
    setCustomerContact("");
    setDueDate(today);
    setJobDescription("");
    setPriceTotal("");
    setPricePaid("");
    setStatus("offen");
    setNotes("");
  }

  return (
    <main style={{ maxWidth: 720, display: "grid", gap: 12 }}>
      <Link href="/app">← Vissza</Link>
      <h1>Új feladat</h1>

      <label>Kunde (Name / Firma)</label>
      <input
        value={customerName}
        onChange={(e) => setCustomerName(e.target.value)}
        placeholder="z.B. Max Mustermann / Muster GmbH"
      />

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <div>
          <label>Kontakt (E-Mail / Telefon)</label>
          <input
            value={customerContact}
            onChange={(e) => setCustomerContact(e.target.value)}
            placeholder="+49..., E-Mail"
          />
        </div>
        <div>
          <label>Fälligkeitsdatum</label>
          <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        </div>
      </div>

      <label>Beschreibung / Was wird graviert?</label>
      <textarea value={jobDescription} onChange={(e) => setJobDescription(e.target.value)} />

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
        <div>
          <label>Preis gesamt (€)</label>
          <input
            value={priceTotal}
            onChange={(e) => setPriceTotal(e.target.value)}
            inputMode="decimal"
          />
        </div>
        <div>
          <label>Bereits bezahlt (€)</label>
          <input
            value={pricePaid}
            onChange={(e) => setPricePaid(e.target.value)}
            inputMode="decimal"
          />
        </div>
        <div>
          <label>Status</label>
          <select value={status} onChange={(e) => setStatus(e.target.value as JobStatus)}>
            <option value="offen">Offen</option>
            <option value="in_arbeit">In Arbeit</option>
            <option value="fertig">Fertig</option>
            <option value="abgegeben">Abgegeben / Bezahlt</option>
          </select>
        </div>
      </div>

      <label>Interne Notizen</label>
      <textarea value={notes} onChange={(e) => setNotes(e.target.value)} />

      <div style={{ display: "flex", gap: 10 }}>
        <button onClick={onSave} disabled={saving}>
          {saving ? "Mentés…" : "Auftrag speichern"}
        </button>
        <button onClick={resetForm} disabled={saving}>
          Formular leeren
        </button>
      </div>
    </main>
  );
}
