
"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/app-shell";
import { createClient } from "@/lib/supabase/browser";

export default function HistoryPage() {
  const [items, setItems] = useState<any[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      const { data, error } = await createClient()
        .from("movement_history_view")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) setError(error.message);
      else setItems(data ?? []);
    }
    load();
  }, []);

  return (
    <AppShell>
      <h1 className="text-2xl font-bold">Movement History</h1>
      <p className="mb-6 mt-1 text-sm text-slate-500">
        Permanent record of warehouse stock movements.
      </p>

      {error && <p className="mb-4 text-red-600">{error}</p>}

      <div className="overflow-x-auto rounded-xl border bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="p-4">Date</th>
              <th className="p-4">Movement</th>
              <th className="p-4">Part Number</th>
              <th className="p-4">Batch</th>
              <th className="p-4">Before</th>
              <th className="p-4">Change</th>
              <th className="p-4">After</th>
              <th className="p-4">Employee</th>
            </tr>
          </thead>
          <tbody>
            {items.map((m) => (
              <tr key={m.id} className="border-t">
                <td className="p-4">{new Date(m.created_at).toLocaleString()}</td>
                <td className="p-4">{m.movement_type}</td>
                <td className="p-4">{m.part_number}</td>
                <td className="p-4">{m.batch_number}</td>
                <td className="p-4">{m.quantity_before}</td>
                <td className="p-4">{m.quantity_delta}</td>
                <td className="p-4">{m.quantity_after}</td>
                <td className="p-4">{m.actor_name}</td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr><td colSpan={8} className="p-8 text-center text-slate-500">
                No movement records found.
              </td></tr>
            )}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}
