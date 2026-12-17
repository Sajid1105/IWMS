
"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/app-shell";
import { createClient } from "@/lib/supabase/browser";
import {
  Boxes, MapPin, PackageCheck, PackageX, RefreshCw
} from "lucide-react";

type Summary = {
  total_locations: number;
  occupied_locations: number;
  empty_locations: number;
  total_units: number;
};

type Movement = {
  id: string;
  movement_type: string;
  quantity_delta: number;
  created_at: string;
  actor_name: string;
  part_number: string;
  batch_number: string;
};

export default function DashboardPage() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [movements, setMovements] = useState<Movement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadDashboard() {
    setLoading(true);
    setError("");

    const supabase = createClient();

    const [summaryResult, movementResult] = await Promise.all([
      supabase.from("dashboard_summary_view").select("*").limit(1),
      supabase
        .from("movement_history_view")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(8),
    ]);

    if (summaryResult.error || movementResult.error) {
      setError(
        summaryResult.error?.message ||
        movementResult.error?.message ||
        "Could not load dashboard."
      );
    } else {
      setSummary(summaryResult.data?.[0] ?? null);
      setMovements(movementResult.data ?? []);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  const cards = [
    {
      title: "Total Locations",
      value: summary?.total_locations ?? 0,
      icon: MapPin,
      color: "text-blue-600 bg-blue-50",
    },
    {
      title: "Occupied Locations",
      value: summary?.occupied_locations ?? 0,
      icon: PackageCheck,
      color: "text-green-600 bg-green-50",
    },
    {
      title: "Empty Locations",
      value: summary?.empty_locations ?? 0,
      icon: PackageX,
      color: "text-orange-600 bg-orange-50",
    },
    {
      title: "Total Stock Quantity",
      value: Number(summary?.total_units ?? 0).toLocaleString(),
      icon: Boxes,
      color: "text-purple-600 bg-purple-50",
    },
  ];

  return (
    <AppShell>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">
            Warehouse overview and inventory activity.
          </p>
        </div>

        <button onClick={loadDashboard}
          className="flex items-center gap-2 rounded-lg border bg-white
          px-4 py-2 text-sm font-medium hover:bg-slate-50">
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      {error && (
        <div className="mb-5 rounded-lg bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-slate-500">Loading dashboard...</p>
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map((card) => {
              const Icon = card.icon;

              return (
                <div key={card.title}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-500">{card.title}</span>
                    <span className={`rounded-lg p-3 ${card.color}`}>
                      <Icon size={21} />
                    </span>
                  </div>
                  <p className="mt-5 text-3xl font-bold text-slate-900">
                    {card.value}
                  </p>
                </div>
              );
            })}
          </div>

          <section className="mt-8 rounded-xl border border-slate-200 bg-white">
            <div className="border-b p-5">
              <h2 className="font-semibold text-slate-900">
                Recent Stock Movements
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Latest inventory receipts and dispatches.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="p-4">Type</th>
                    <th className="p-4">Part Number</th>
                    <th className="p-4">Batch</th>
                    <th className="p-4">Quantity Change</th>
                    <th className="p-4">Employee</th>
                    <th className="p-4">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {movements.map((m) => (
                    <tr key={m.id} className="border-t">
                      <td className="p-4">
                        <span className={`rounded-full px-2 py-1 text-xs font-semibold
                          ${m.movement_type === "IN"
                            ? "bg-green-50 text-green-700"
                            : "bg-red-50 text-red-700"}`}>
                          {m.movement_type}
                        </span>
                      </td>
                      <td className="p-4 font-medium">{m.part_number}</td>
                      <td className="p-4">{m.batch_number}</td>
                      <td className="p-4">{m.quantity_delta}</td>
                      <td className="p-4">{m.actor_name}</td>
                      <td className="p-4">
                        {new Date(m.created_at).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                  {movements.length === 0 && (
                    <tr><td colSpan={6} className="p-8 text-center text-slate-500">
                      No stock movements recorded yet.
                    </td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </AppShell>
  );
}
