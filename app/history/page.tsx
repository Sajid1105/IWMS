"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, RefreshCw } from "lucide-react";
import AppShell from "@/components/app-shell";
import { createClient } from "@/lib/supabase/browser";
import {
  formatLocation,
  isAllowedRackCode,
  type MovementRecord,
} from "@/lib/types";

export default function HistoryPage() {
  const [items, setItems] = useState<MovementRecord[]>([]);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    const db = createClient();

    const [viewRes, detailRes] = await Promise.all([
      db
        .from("movement_history_view")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(250),
      db
        .from("stock_movements")
        .select(
          "id,note,inventory_batches(plant,production_date,materials(customer_code,material_name,base_unit),rack_locations(row_code,column_code,racks(rack_code)))"
        )
        .order("created_at", { ascending: false })
        .limit(250),
    ]);

    if (viewRes.error) {
      setError(viewRes.error.message);
      setLoading(false);
      return;
    }

    const detailMap = new Map<string, any>();
    for (const d of detailRes.data ?? []) {
      detailMap.set(d.id, d);
    }

    const merged: MovementRecord[] = (viewRes.data ?? []).map((m: any) => {
      const detail = detailMap.get(m.id);
      const batch = detail?.inventory_batches;
      const mat = batch?.materials;
      const loc = batch?.rack_locations;
      const rack = loc?.racks;

      return {
        ...m,
        material_name: mat?.material_name ?? null,
        customer_code: mat?.customer_code ?? null,
        base_unit: mat?.base_unit ?? "PCS",
        plant: batch?.plant ?? null,
        production_date: batch?.production_date ?? null,
        rack_code: rack?.rack_code ?? null,
        row_code: loc?.row_code ?? null,
        column_code: loc?.column_code ?? null,
        note: detail?.note ?? null,
      };
    });

    // Keep movements for Racks A-D (or movements where rack metadata isn't available)
    setItems(
      merged.filter((m) => !m.rack_code || isAllowedRackCode(m.rack_code))
    );
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((m) => {
      if (typeFilter !== "ALL" && m.movement_type !== typeFilter) return false;
      if (!q) return true;
      return [
        m.part_number,
        m.customer_code ?? "",
        m.material_name ?? "",
        m.batch_number,
        m.actor_name,
        m.plant ?? "",
        m.rack_code ?? "",
        m.row_code ?? "",
        m.column_code ?? "",
      ].some((v) => v.toLowerCase().includes(q));
    });
  }, [items, search, typeFilter]);

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Movement History
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Immutable audit ledger of all receipts, dispatches, and stock
            changes.
          </p>
        </div>

        <button
          onClick={load}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filters */}
      <div className="mb-5 grid gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs sm:grid-cols-3">
        <div className="relative sm:col-span-2">
          <Search
            size={18}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400"
          />
          <input
            className="field pl-10"
            placeholder="Search part no., customer code, batch, employee..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="field"
        >
          <option value="ALL">All Movement Types</option>
          <option value="IN">IN (Received)</option>
          <option value="OUT">OUT (Dispatched)</option>
          <option value="ADJUSTMENT">ADJUSTMENT</option>
          <option value="TRANSFER_IN">TRANSFER_IN</option>
          <option value="TRANSFER_OUT">TRANSFER_OUT</option>
        </select>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Mobile Cards */}
      <div className="space-y-3 md:hidden">
        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
            Loading movement history...
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            No movement records found.
          </div>
        ) : (
          filtered.map((m) => (
            <div
              key={m.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                    m.movement_type === "IN"
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-rose-50 text-rose-700"
                  }`}
                >
                  {m.movement_type}
                </span>
                <span className="text-xs text-slate-500">
                  {new Date(m.created_at).toLocaleString()}
                </span>
              </div>

              <div className="mt-2 flex items-baseline justify-between gap-2">
                <div>
                  <p className="font-mono text-sm font-bold text-slate-900">
                    {m.part_number}
                  </p>
                  <p className="text-xs text-slate-500">
                    {m.customer_code ? `Cust: ${m.customer_code}` : ""}
                    {m.plant ? ` · Plant ${m.plant}` : ""}
                  </p>
                </div>
                <p
                  className={`text-base font-bold tabular-nums ${
                    Number(m.quantity_delta) >= 0
                      ? "text-emerald-600"
                      : "text-rose-600"
                  }`}
                >
                  {Number(m.quantity_delta) > 0
                    ? `+${m.quantity_delta}`
                    : m.quantity_delta}{" "}
                  {m.base_unit || "PCS"}
                </p>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-xs">
                <div>
                  <span className="block text-slate-400">Before</span>
                  <span className="font-semibold tabular-nums">
                    {m.quantity_before}
                  </span>
                </div>
                <div>
                  <span className="block text-slate-400">After</span>
                  <span className="font-semibold tabular-nums">
                    {m.quantity_after}
                  </span>
                </div>
                <div>
                  <span className="block text-slate-400">Location</span>
                  <span className="font-mono font-semibold">
                    {formatLocation(m.rack_code, m.row_code, m.column_code)}
                  </span>
                </div>
              </div>

              <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500">
                <span className="font-mono truncate">{m.batch_number}</span>
                <span className="shrink-0 font-medium text-slate-700">
                  {m.actor_name}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop Table */}
      <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs md:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3.5">Date</th>
              <th className="px-4 py-3.5">Type</th>
              <th className="px-4 py-3.5">Part Number</th>
              <th className="px-4 py-3.5">Customer</th>
              <th className="px-4 py-3.5">Location</th>
              <th className="px-4 py-3.5">Before</th>
              <th className="px-4 py-3.5">Change</th>
              <th className="px-4 py-3.5">After</th>
              <th className="px-4 py-3.5">Employee</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((m) => (
              <tr key={m.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3.5 text-xs text-slate-500">
                  {new Date(m.created_at).toLocaleString()}
                </td>
                <td className="px-4 py-3.5">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      m.movement_type === "IN"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-rose-50 text-rose-700"
                    }`}
                  >
                    {m.movement_type}
                  </span>
                </td>
                <td className="px-4 py-3.5 font-mono font-semibold text-slate-900">
                  {m.part_number}
                </td>
                <td className="px-4 py-3.5 font-mono text-xs text-slate-600">
                  {m.customer_code || "—"}
                </td>
                <td className="px-4 py-3.5 font-mono text-xs text-slate-700">
                  {formatLocation(m.rack_code, m.row_code, m.column_code)}
                </td>
                <td className="px-4 py-3.5 tabular-nums text-slate-600">
                  {m.quantity_before}
                </td>
                <td
                  className={`px-4 py-3.5 font-bold tabular-nums ${
                    Number(m.quantity_delta) >= 0
                      ? "text-emerald-600"
                      : "text-rose-600"
                  }`}
                >
                  {Number(m.quantity_delta) > 0
                    ? `+${m.quantity_delta}`
                    : m.quantity_delta}
                </td>
                <td className="px-4 py-3.5 font-semibold tabular-nums text-slate-900">
                  {m.quantity_after}
                </td>
                <td className="px-4 py-3.5 text-slate-700">{m.actor_name}</td>
              </tr>
            ))}
            {!loading && filtered.length === 0 && (
              <tr>
                <td colSpan={9} className="p-8 text-center text-slate-500">
                  No movement records found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}
