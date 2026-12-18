"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Search, RefreshCw, PackagePlus, MapPin } from "lucide-react";
import AppShell from "@/components/app-shell";
import { createClient } from "@/lib/supabase/browser";
import {
  ALLOWED_RACKS,
  PLANTS,
  formatDateShort,
  formatLocation,
  isAllowedRackCode,
  type InventoryItem,
} from "@/lib/types";

export default function InventoryPage() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [search, setSearch] = useState("");
  const [rackFilter, setRackFilter] = useState("ALL");
  const [plantFilter, setPlantFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadInventory() {
    setLoading(true);
    setError("");

    const { data, error } = await createClient()
      .from("inventory_view")
      .select("*")
      .order("part_number");

    if (error) {
      setError(error.message);
    } else {
      const allowed = ((data ?? []) as InventoryItem[]).filter((item) =>
        isAllowedRackCode(item.rack_code)
      );
      setItems(allowed);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadInventory();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (rackFilter !== "ALL" && item.rack_code.toUpperCase() !== rackFilter) {
        return false;
      }
      if (plantFilter !== "ALL" && (item.plant || "") !== plantFilter) {
        return false;
      }
      if (!q) return true;
      return [
        item.material_name,
        item.part_number,
        item.customer_code ?? "",
        item.batch_number,
        item.plant ?? "",
        item.rack_code,
        item.row_code,
        item.column_code,
      ].some((v) => v.toLowerCase().includes(q));
    });
  }, [items, search, rackFilter, plantFilter]);

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Inventory
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Live stock across Racks A–D with part, customer, plant, and
            production details.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={loadInventory}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <Link href="/receive" className="primary px-4 py-2.5 text-sm">
            <PackagePlus size={16} />
            <span>Receive</span>
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="mb-5 grid gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs sm:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Search
            size={18}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400"
          />
          <input
            className="field pl-10"
            placeholder="Search part no., customer code, description, batch..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          value={rackFilter}
          onChange={(e) => setRackFilter(e.target.value)}
          className="field"
        >
          <option value="ALL">All Racks (A–D)</option>
          {ALLOWED_RACKS.map((r) => (
            <option key={r} value={r}>
              Rack {r}
            </option>
          ))}
        </select>

        <select
          value={plantFilter}
          onChange={(e) => setPlantFilter(e.target.value)}
          className="field"
        >
          <option value="ALL">All Plants</option>
          {PLANTS.map((p) => (
            <option key={p} value={p}>
              Plant {p}
            </option>
          ))}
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
            Loading inventory...
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            No inventory records found.
          </div>
        ) : (
          filtered.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-mono text-base font-bold text-slate-900">
                    {item.part_number}
                  </p>
                  <p className="text-xs font-medium text-slate-500">
                    Customer:{" "}
                    <span className="font-mono font-semibold text-slate-700">
                      {item.customer_code || "—"}
                    </span>
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 font-mono text-xs font-bold text-blue-700">
                  <MapPin size={12} />
                  {formatLocation(
                    item.rack_code,
                    item.row_code,
                    item.column_code
                  )}
                </span>
              </div>

              <p className="mt-2 text-sm text-slate-700">
                {item.material_name}
              </p>

              <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-xs">
                <div>
                  <span className="block text-slate-400">Quantity</span>
                  <span className="font-bold text-slate-900 tabular-nums">
                    {item.quantity} {item.base_unit}
                  </span>
                </div>
                <div>
                  <span className="block text-slate-400">Plant</span>
                  <span className="font-semibold text-slate-800">
                    {item.plant || "—"}
                  </span>
                </div>
                <div>
                  <span className="block text-slate-400">Prod. Date</span>
                  <span className="font-semibold text-slate-800">
                    {formatDateShort(item.production_date)}
                  </span>
                </div>
              </div>

              <p className="mt-2.5 font-mono text-[11px] text-slate-400">
                Batch: {item.batch_number}
              </p>
            </div>
          ))
        )}
      </div>

      {/* Desktop Table */}
      <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs md:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3.5">Part Number</th>
              <th className="px-4 py-3.5">Customer Code</th>
              <th className="px-4 py-3.5">Part Description</th>
              <th className="px-4 py-3.5">Quantity</th>
              <th className="px-4 py-3.5">Prod. Date</th>
              <th className="px-4 py-3.5">Plant</th>
              <th className="px-4 py-3.5">Location</th>
              <th className="px-4 py-3.5">Batch</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((item) => (
              <tr key={item.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3.5 font-mono font-semibold text-slate-900">
                  {item.part_number}
                </td>
                <td className="px-4 py-3.5 font-mono text-xs font-semibold text-slate-700">
                  {item.customer_code || "—"}
                </td>
                <td className="max-w-xs truncate px-4 py-3.5 text-slate-700">
                  {item.material_name}
                </td>
                <td className="px-4 py-3.5 font-bold text-slate-900 tabular-nums">
                  {item.quantity}{" "}
                  <span className="text-xs font-normal text-slate-500">
                    {item.base_unit}
                  </span>
                </td>
                <td className="px-4 py-3.5 text-xs text-slate-600">
                  {formatDateShort(item.production_date)}
                </td>
                <td className="px-4 py-3.5">
                  {item.plant ? (
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                      {item.plant}
                    </span>
                  ) : (
                    <span className="text-slate-400">—</span>
                  )}
                </td>
                <td className="px-4 py-3.5">
                  <span className="inline-flex items-center rounded-lg bg-blue-50 px-2.5 py-1 font-mono text-xs font-bold text-blue-700">
                    {formatLocation(
                      item.rack_code,
                      item.row_code,
                      item.column_code
                    )}
                  </span>
                </td>
                <td className="px-4 py-3.5 font-mono text-xs text-slate-500">
                  {item.batch_number}
                </td>
              </tr>
            ))}
            {!loading && filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="p-8 text-center text-slate-500">
                  No inventory records found.
                </td>
              </tr>
            )}
            {loading && (
              <tr>
                <td colSpan={8} className="p-8 text-center text-slate-500">
                  Loading inventory...
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-xs font-medium text-slate-500">
        Showing {filtered.length} of {items.length} active batches in Racks A–D.
      </p>
    </AppShell>
  );
}
