import { NextResponse } from "next/server";
import { promises as fs } from "fs";

export const dynamic = "force-dynamic";

// A figyelő (anfrage-watcher.mjs) ebbe a lokális JSON-ba írja a leadeket.
const LEADS_FILE =
  process.env.ANFRAGEN_FILE || "/Users/farkasbence/WL_projekt/store/anfragen.json";

async function readLeads(): Promise<Record<string, unknown>[]> {
  try {
    const raw = await fs.readFile(LEADS_FILE, "utf8");
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export async function GET() {
  const arr = await readLeads();
  arr.sort(
    (a, b) =>
      new Date(String(b.receivedAt)).getTime() - new Date(String(a.receivedAt)).getTime()
  );
  return NextResponse.json({ anfragen: arr });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const id = body?.id as string | undefined;
  const status = body?.status as string | undefined;
  if (!id || !status || !["new", "converted", "dismissed"].includes(status)) {
    return NextResponse.json({ error: "id und gültiger status erforderlich" }, { status: 400 });
  }
  const arr = await readLeads();
  const rec = arr.find((x) => x.id === id);
  if (!rec) return NextResponse.json({ error: "Anfrage nicht gefunden" }, { status: 404 });
  rec.status = status;
  await fs.writeFile(LEADS_FILE, JSON.stringify(arr, null, 2));
  return NextResponse.json({ ok: true });
}
