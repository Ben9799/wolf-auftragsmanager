"use client";

import { useAuth } from "@/lib/auth";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import Link from "next/link";

export default function LoginPage() {
  const { user, loading, loginWithGoogle } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) router.push("/app");
  }, [loading, user, router]);

  return (
    <main style={{ display: "grid", gap: 12, maxWidth: 520 }}>
      <Link href="/">← Vissza</Link>
      <h1>Belépés</h1>
      <p>Google belépéssel hozzáférést kérünk a naptár események létrehozásához.</p>
      <button onClick={loginWithGoogle}>Belépés Google-val</button>
    </main>
  );
}
