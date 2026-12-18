"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Boxes,
  MapPin,
  PackageCheck,
  PackageX,
  RefreshCw,
  PackagePlus,
  Truck,
  Warehouse,
  ArrowRight,
} from "lucide-react";
import AppShell from "@/components/app-shell";
import { createClient } from "@/lib/supabase/browser";
import {
  formatLocation,
  isAllowedRackCode,
  type InventoryItem,
  type MovementRecord,
  type Rack,
  type RackLocation,
} from "@/lib/types";

type Summary = {
  total_locations: number;
  occupied_locations: number;
  empty_locations: number;
  total_units: number;
};

export default function DashboardPage() {
  const [summary, setSummary] = useState<Summary>({
    total_locations: 0,
    occupied_locations: 0,
    empty_locations: 0,
    total_units: 0,
  });
  const [movements, setMovements] = useState<MovementRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadDashboard() {
    setLoading(true);
    setError("");

    const supabase = createClient();

    const [racksRes, locsRes, invRes, movViewRes, movDetailsRes] =
      await Promise.all([
        supabase
          .from("racks")
          .select("id,rack_code,active")
          .eq("active", true),
        supabase
          .from("rack_locations")
          .select("id,rack_id,row_code,column_code,active")
          .eq("active", true),
        supabase.from("inventory_view").select("*"),
        supabase
          .from("movement_history_view")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(8),
        supabase
          .from("stock_movements")
          .select(
            "id,note,inventory_batches(plant,production_date,materials(customer_code,material_name,base_unit),rack_locations(row_code,column_code,racks(rack_code)))"
          )
          .order("created_at", { ascending: false })
          .limit(8),
      ]);

    if (
      racksRes.error ||
      locsRes.error ||
      invRes.error ||
      movViewRes.error
    ) {
      setError(
        racksRes.error?.message ||
          locsRes.error?.message ||
          invRes.error?.message ||
          movViewRes.error?.message ||
          "Could not load dashboard."
      );
      setLoading(false);
      return;
    }

    const allowedRacks = ((racksRes.data ?? []) as Rack[]).filter((r) =>
      isAllowedRackCode(r.rack_code)
    );
    const allowedRackIds = new Set(allowedRacks.map((r) => r.id));
    const allowedLocations = ((locsRes.data ?? []) as RackLocation[]).filter(
      (l) => allowedRackIds.has(l.rack_id)
    );
    const allowedInventory = ((invRes.data ?? []) as InventoryItem[]).filter(
      (item) => isAllowedRackCode(item.rack_code)
    );

    const occupiedKeys = new Set(
      allowedInventory.map(
        (item) => `${item.rack_code}|${item.row_code}|${item.column_code}`
      )
    );
    const totalLocs = allowedLocations.length;
    const occupiedLocs = occupiedKeys.size;
    const emptyLocs = Math.max(0, totalLocs - occupiedLocs);
    const totalUnits = allowedInventory.reduce(
      (acc, item) => acc + Number(item.quantity || 0),
      0
    );

    setSummary({
      total_locations: totalLocs,
      occupied_locations: occupiedLocs,
      empty_locations: emptyLocs,
      total_units: totalUnits,
    });

    // Merge movement_history_view with enriched batch/material/location metadata
    const detailsMap = new Map<string, any>();
    for (const d of movDetailsRes.data ?? []) {
      detailsMap.set(d.id, d);
    }

    const mergedMovements: MovementRecord[] = (movViewRes.data ?? []).map(
      (m: any) => {
        const detail = detailsMap.get(m.id);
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
      }
    );

    setMovements(mergedMovements);
    setLoading(false);
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  const occupancyPct =
    summary.total_locations > 0
      ? Math.round((summary.occupied_locations / summary.total_locations) * 100)
      : 0;

  const cards = [
    {
      title: "Rack A–D Positions",
      value: summary.total_locations,
      icon: MapPin,
      color: "text-blue-600 bg-blue-50",
    },
    {
      title: "Occupied Positions",
      value: summary.occupied_locations,
      icon: PackageCheck,
      color: "text-emerald-600 bg-emerald-50",
    },
    {
      title: "Empty Positions",
      value: summary.empty_locations,
      icon: PackageX,
      color: "text-amber-600 bg-amber-50",
    },
    {
      title: "Total Stock Units",
      value: Number(summary.total_units).toLocaleString(),
      icon: Boxes,
      color: "text-indigo-600 bg-indigo-50",
    },
  ];

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Warehouse Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Live capacity across Racks A–D and recent stock movements.
          </p>
        </div>

        <button
          onClick={loadDashboard}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Quick Actions */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Link
          href="/receive"
          className="flex items-center justify-between rounded-2xl border border-blue-200 bg-blue-600 p-4 text-white shadow-sm transition hover:bg-blue-700"
        >
          <div>
            <PackagePlus size={20} className="mb-2 opacity-90" />
            <p className="text-sm font-bold">Receive Stock</p>
            <p className="text-[11px] text-blue-100">Log incoming</p>
          </div>
          <ArrowRight size={16} className="opacity-80" />
        </Link>

        <Link
          href="/dispatch"
          className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 shadow-xs transition hover:border-slate-300 hover:bg-slate-50"
        >
          <div>
            <Truck size={20} className="mb-2 text-amber-600" />
            <p className="text-sm font-bold">Dispatch</p>
            <p className="text-[11px] text-slate-500">Ship batches</p>
          </div>
          <ArrowRight size={16} className="text-slate-400" />
        </Link>

        <Link
          href="/inventory"
          className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 shadow-xs transition hover:border-slate-300 hover:bg-slate-50"
        >
          <div>
            <Boxes size={20} className="mb-2 text-indigo-600" />
            <p className="text-sm font-bold">Inventory</p>
            <p className="text-[11px] text-slate-500">Search stock</p>
          </div>
          <ArrowRight size={16} className="text-slate-400" />
        </Link>

        <Link
          href="/racks"
          className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 shadow-xs transition hover:border-slate-300 hover:bg-slate-50"
        >
          <div>
            <Warehouse size={20} className="mb-2 text-emerald-600" />
            <p className="text-sm font-bold">Rack Map</p>
            <p className="text-[11px] text-slate-500">Racks A–D</p>
          </div>
          <ArrowRight size={16} className="text-slate-400" />
        </Link>
      </div>

      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
            />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            {cards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.title}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-500 sm:text-sm">
                      {card.title}
                    </span>
                    <span className={`rounded-xl p-2.5 ${card.color}`}>
                      <Icon size={19} />
                    </span>
                  </div>
                  <p className="mt-4 text-2xl font-bold text-slate-900 tabular-nums sm:text-3xl">
                    {card.value}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Capacity Utilization Bar */}
          <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-slate-700">
                Rack A–D Space Utilization
              </span>
              <span className="font-bold text-slate-900 tabular-nums">
                {occupancyPct}% ({summary.occupied_locations} /{" "}
                {summary.total_locations} bins)
              </span>
            </div>
            <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-blue-600 transition-all duration-500"
                style={{ width: `${occupancyPct}%` }}
              />
            </div>
          </div>

          {/* Recent Stock Movements */}
          <section className="mt-6 rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Recent Stock Movements
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Latest receipts and dispatches across the warehouse
                </p>
              </div>
              <Link
                href="/history"
                className="text-xs font-semibold text-blue-600 hover:underline sm:text-sm"
              >
                View all
              </Link>
            </div>

            {/* Mobile Card List */}
            <div className="divide-y divide-slate-100 md:hidden">
              {movements.map((m) => (
                <div key={m.id} className="space-y-2 p-4">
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
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="font-mono text-sm font-bold text-slate-900">
                      {m.part_number}
                    </p>
                    <p
                      className={`font-bold tabular-nums ${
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
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                    {m.customer_code && (
                      <span>Cust: {m.customer_code}</span>
                    )}
                    {m.rack_code && (
                      <span className="font-mono">
                        {formatLocation(m.rack_code, m.row_code, m.column_code)}
                      </span>
                    )}
                    <span>By {m.actor_name}</span>
                  </div>
                </div>
              ))}
              {movements.length === 0 && (
                <p className="p-8 text-center text-sm text-slate-500">
                  No stock movements recorded yet.
                </p>
              )}
            </div>

            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Type</th>
                    <th className="px-5 py-3.5">Part Number</th>
                    <th className="px-5 py-3.5">Customer</th>
                    <th className="px-5 py-3.5">Location</th>
                    <th className="px-5 py-3.5">Qty Change</th>
                    <th className="px-5 py-3.5">Employee</th>
                    <th className="px-5 py-3.5">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {movements.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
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
                      <td className="px-5 py-3.5 font-mono font-semibold text-slate-900">
                        {m.part_number}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-600">
                        {m.customer_code || "—"}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-700">
                        {formatLocation(m.rack_code, m.row_code, m.column_code)}
                      </td>
                      <td
                        className={`px-5 py-3.5 font-bold tabular-nums ${
                          Number(m.quantity_delta) >= 0
                            ? "text-emerald-600"
                            : "text-rose-600"
                        }`}
                      >
                        {Number(m.quantity_delta) > 0
                          ? `+${m.quantity_delta}`
                          : m.quantity_delta}{" "}
                        {m.base_unit || "PCS"}
                      </td>
                      <td className="px-5 py-3.5 text-slate-700">
                        {m.actor_name}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-500">
                        {new Date(m.created_at).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                  {movements.length === 0 && (
                    <tr>
                      <td
                        colSpan={7}
                        className="p-8 text-center text-slate-500"
                      >
                        No stock movements recorded yet.
                      </td>
                    </tr>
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
