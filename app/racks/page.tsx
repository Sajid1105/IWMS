
"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/app-shell";
import { createClient } from "@/lib/supabase/browser";

export default function RacksPage() {
  const [racks, setRacks] = useState<any[]>([]);
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    const { data, error } = await createClient()
      .from("racks")
      .select("*")
      .order("rack_code");

    if (error) setMessage(error.message);
    else setRacks(data ?? []);
  }

  useEffect(() => { load(); }, []);

  async function addRack(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");

    const { error } = await createClient().from("racks").insert({
      rack_code: code.trim(),
      description: description.trim() || null,
    });

    if (error) setMessage(error.message);
    else {
      setMessage("Rack created.");
      setCode("");
      setDescription("");
      load();
    }
  }

  return (
    <AppShell>
      <h1 className="text-2xl font-bold">Rack Management</h1>
      <p className="mb-6 mt-1 text-sm text-slate-500">
        Manage warehouse racks.
      </p>

      <form onSubmit={addRack}
        className="mb-6 grid max-w-3xl gap-3 rounded-xl border bg-white p-5 md:grid-cols-3">
        <input required placeholder="Rack code (e.g. RACK-A)"
          value={code} onChange={(e) => setCode(e.target.value)}
          className="rounded-lg border p-3" />
        <input placeholder="Description"
          value={description} onChange={(e) => setDescription(e.target.value)}
          className="rounded-lg border p-3" />
        <button className="rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white">
          Add Rack
        </button>
      </form>

      {message && <p className="mb-4 text-sm text-blue-700">{message}</p>}

      <div className="overflow-x-auto rounded-xl border bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="p-4">Rack Code</th>
              <th className="p-4">Description</th>
              <th className="p-4">Status</th>
            </tr>
          </thead>
          <tbody>
            {racks.map((r) => (
              <tr key={r.id} className="border-t">
                <td className="p-4 font-semibold">{r.rack_code}</td>
                <td className="p-4">{r.description || "—"}</td>
                <td className="p-4">{r.active ? "Active" : "Inactive"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}
