import { Job } from "./types";

export type AnfrageStatus = "new" | "converted" | "dismissed";

export type Anfrage = {
  id: string;
  receivedAt: string; // ISO
  subject: string;
  name: string;
  email: string;
  telefon: string;
  firma: string;
  material: string;
  stueckzahl: string;
  richtpreis: string;
  nachricht: string;
  vorschau: string;
  svg: string;
  fields: Record<string, string>;
  status: AnfrageStatus;
};

export async function listAnfragen(): Promise<Anfrage[]> {
  const res = await fetch("/api/anfragen", { cache: "no-store" });
  if (!res.ok) throw new Error("Anfragen laden fehlgeschlagen");
  const data = await res.json();
  return (data.anfragen as Anfrage[]) || [];
}

export async function setAnfrageStatus(id: string, status: AnfrageStatus): Promise<void> {
  const res = await fetch("/api/anfragen", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id, status }),
  });
  if (!res.ok) throw new Error("Status aktualisieren fehlgeschlagen");
}

// "140,33 € netto (Richtwert)" → 140.33 ; ha nincs szám → 0
export function parsePrice(s: string): number {
  if (!s) return 0;
  const m = s.match(/(\d{1,3}(?:[.\s]\d{3})*|\d+)(?:,(\d{1,2}))?/);
  if (!m) return 0;
  const intPart = m[1].replace(/[.\s]/g, "");
  const dec = m[2] ? "." + m[2] : "";
  const val = parseFloat(intPart + dec);
  return Number.isFinite(val) ? val : 0;
}

// Lead → új Job mező-leképezés (a Firestore addJob ezt kapja, id nélkül)
export function anfrageToJob(a: Anfrage): Omit<Job, "id"> {
  const contactParts = [a.email, a.telefon].filter((x) => x && x !== "–");
  const descLines: string[] = [];
  if (a.subject) descLines.push(a.subject);
  if (a.material && a.material !== "–") descLines.push(`Material: ${a.material}`);
  if (a.stueckzahl && a.stueckzahl !== "–") descLines.push(`Stückzahl: ${a.stueckzahl}`);
  if (a.nachricht && a.nachricht !== "–") descLines.push(a.nachricht);

  const noteLines: string[] = [];
  if (a.firma && a.firma !== "–") noteLines.push(`Firma: ${a.firma}`);
  if (a.richtpreis) noteLines.push(`Richtpreis: ${a.richtpreis}`);
  if (a.vorschau && /^https?:/i.test(a.vorschau)) noteLines.push(`Vorschau: ${a.vorschau}`);
  if (a.svg && /^https?:/i.test(a.svg)) noteLines.push(`SVG: ${a.svg}`);
  noteLines.push(`(Aus Anfrage vom ${new Date(a.receivedAt).toLocaleString("de-DE")})`);

  return {
    customerName: a.name || a.firma || "Unbekannt",
    customerContact: contactParts.join(" · "),
    dueDate: "",
    jobDescription: descLines.join("\n"),
    priceTotal: parsePrice(a.richtpreis),
    pricePaid: 0,
    status: "offen",
    notes: noteLines.join("\n"),
    createdAt: new Date().toISOString(),
  };
}
