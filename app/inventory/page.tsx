
"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/app-shell";
import { createClient } from "@/lib/supabase/browser";
import { Search, RefreshCw } from "lucide-react";

type InventoryItem = {
  id: string;
  material_name: string;
  part_number: string;
  batch_number: string;
  quantity: number;
  base_unit: string;
  rack_code: string;
  row_code: string;
};

export default function InventoryPage() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadInventory() {
    setLoading(true);
    setError("");

    const { data, error } = await createClient()
      .from("inventory_view")
      .select("*")
      .order("part_number");

    if (error) setError(error.message);
    else setItems(data ?? []);

    setLoading(false);
  }

  useEffect(() => {
    loadInventory();
  }, []);

  const filtered = items.filter((item) =>
    [
      item.material_name,
      item.part_number,
      item.batch_number,
      item.rack_code,
      item.row_code,
    ].some((v) => v?.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Inventory</h1>
          <p className="mt-1 text-sm text-slate-500">
            Search materials, batches and warehouse locations.
          </p>
        </div>
        <button onClick={loadInventory}
          className="flex items-center gap-2 rounded-lg border bg-white px-4 py-2 text-sm">
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      <div className="mb-5 flex items-center gap-3 rounded-xl border bg-white px-4 py-3">
        <Search size={19} className="text-slate-400" />
        <input
          className="w-full outline-none"
          placeholder="Search part number, material, batch, rack or row..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      <div className="overflow-x-auto rounded-xl border bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="p-4">Part Number</th>
              <th className="p-4">Material</th>
              <th className="p-4">Batch</th>
              <th className="p-4">Quantity</th>
              <th className="p-4">Unit</th>
              <th className="p-4">Rack</th>
              <th className="p-4">Row</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((item) => (
              <tr key={item.id} className="border-t hover:bg-slate-50">
                <td className="p-4 font-semibold">{item.part_number}</td>
                <td className="p-4">{item.material_name}</td>
                <td className="p-4">{item.batch_number}</td>
                <td className="p-4 font-semibold">{item.quantity}</td>
                <td className="p-4">{item.base_unit}</td>
                <td className="p-4">{item.rack_code}</td>
                <td className="p-4">{item.row_code}</td>
              </tr>
            ))}
            {!loading && filtered.length === 0 && (
              <tr><td colSpan={7} className="p-8 text-center text-slate-500">
                No inventory records found.
              </td></tr>
            )}
            {loading && (
              <tr><td colSpan={7} className="p-8 text-center">
                Loading inventory...
              </td></tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-sm text-slate-500">
        Showing {filtered.length} of {items.length} records.
      </p>
    </AppShell>
  );
}
