import Link from "next/link";

export default function Home() {
  return (
    <main style={{ display: "grid", gap: 12 }}>

      <h1>Wolf Auftragsmanager</h1>
      <p>Belépés után feladatokat kezelsz és Google Naptárba tudod menteni.</p>
      <Link href="/login">Tovább a belépéshez →</Link>
    </main>
  );
}
