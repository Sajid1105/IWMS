"use client";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/browser";

export default function LoginForm() {
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const router=useRouter();

  async function submit(e:FormEvent) {
    e.preventDefault(); setError(""); setBusy(true);
    try {
      const supabase=createClient();
      const {error}=await supabase.auth.signInWithPassword({email,password});
      if(error) throw error;
      router.replace("/dashboard"); router.refresh();
    } catch(err) {
      setError(err instanceof Error ? err.message : "Sign in failed.");
    } finally { setBusy(false); }
  }
  return <form onSubmit={submit} className="panel w-full max-w-md space-y-4">
    <h1 className="text-2xl font-bold">Employee sign in</h1>
    <label className="block">Email
      <input className="field mt-1" type="email" autoComplete="username"
        value={email} onChange={e=>setEmail(e.target.value)} required />
    </label>
    <label className="block">Password
      <input className="field mt-1" type="password" autoComplete="current-password"
        value={password} onChange={e=>setPassword(e.target.value)} required />
    </label>
    {error && <p role="alert" className="text-red-700">{error}</p>}
    <button className="primary w-full" disabled={busy}>
      {busy ? "Signing in…" : "Sign in"}
    </button>
  </form>;
}
