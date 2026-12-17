
"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/app-shell";
import { createClient } from "@/lib/supabase/browser";

export default function ReceivePage() {
  const [form, setForm] = useState({
    part: "",
    material: "",
    description: "",
    batch: "",
    quantity: "",
    unit: "pcs",
    rack: "",
    row: "",
    remarks: "",
  });

  const [racks, setRacks] = useState<{id:string; rack_code:string}[]>([]);
  const [rows, setRows] = useState<{id:string; row_code:string; rack_id:string}[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    async function loadLocations() {
      const db = createClient();
      const [r, l] = await Promise.all([
        db.from("racks").select("id,rack_code").eq("active", true),
        db.from("rack_locations").select("id,row_code,rack_id").eq("active", true),
      ]);
      if (!r.error) setRacks(r.data ?? []);
      if (!l.error) setRows(l.data ?? []);
    }
    loadLocations();
  }, []);

  const availableRows = rows.filter((r) => r.rack_id === form.rack);

  function update(key: string, value: string) {
    setForm((old) => ({ ...old, [key]: value }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage("");

    const db = createClient();
    const { error } = await db.rpc("receive_stock", {
      p_part_number: form.part.trim(),
      p_material_name: form.material.trim(),
      p_description: form.description.trim() || null,
      p_batch_number: form.batch.trim(),
      p_quantity: Number(form.quantity),
      p_unit: form.unit.trim(),
      p_rack_code: racks.find((r) => r.id === form.rack)?.rack_code,
      p_row_code: form.row,
      p_remarks: form.remarks.trim() || null,
    });

    setBusy(false);

    if (error) {
      setMessage(error.message);
    } else {
      setMessage("Stock received successfully.");
      setForm({
        part: "", material: "", description: "", batch: "",
        quantity: "", unit: "pcs", rack: "", row: "", remarks: "",
      });
    }
  }

  return (
    <AppShell>
      <h1 className="text-2xl font-bold">Receive Stock</h1>
      <p className="mb-6 mt-1 text-sm text-slate-500">
        Record incoming materials and assign a warehouse location.
      </p>

      <form onSubmit={submit}
        className="max-w-3xl space-y-5 rounded-xl border bg-white p-6">
        <div className="grid gap-4 md:grid-cols-2">
          {[
            ["part", "Part Number"],
            ["material", "Material Name"],
            ["batch", "Batch Number"],
            ["quantity", "Quantity"],
            ["unit", "Unit"],
          ].map(([key, label]) => (
            <label key={key} className="text-sm font-medium">
              {label}
              <input
                required
                type={key === "quantity" ? "number" : "text"}
                min={key === "quantity" ? "0.001" : undefined}
                step={key === "quantity" ? "0.001" : undefined}
                value={form[key as keyof typeof form]}
                onChange={(e) => update(key, e.target.value)}
                className="mt-2 w-full rounded-lg border p-3 font-normal"
              />
            </label>
          ))}

          <label className="text-sm font-medium">
            Rack
            <select required value={form.rack}
              onChange={(e) => {
                update("rack", e.target.value);
                update("row", "");
              }}
              className="mt-2 w-full rounded-lg border bg-white p-3">
              <option value="">Select rack</option>
              {racks.map((r) => (
                <option key={r.id} value={r.id}>{r.rack_code}</option>
              ))}
            </select>
          </label>

          <label className="text-sm font-medium">
            Row
            <select required value={form.row}
              onChange={(e) => update("row", e.target.value)}
              className="mt-2 w-full rounded-lg border bg-white p-3">
              <option value="">Select row</option>
              {availableRows.map((r) => (
                <option key={r.id} value={r.row_code}>{r.row_code}</option>
              ))}
            </select>
          </label>
        </div>

        <label className="block text-sm font-medium">
          Description
          <textarea value={form.description}
            onChange={(e) => update("description", e.target.value)}
            className="mt-2 w-full rounded-lg border p-3" />
        </label>

        <label className="block text-sm font-medium">
          Remarks
          <textarea value={form.remarks}
            onChange={(e) => update("remarks", e.target.value)}
            className="mt-2 w-full rounded-lg border p-3" />
        </label>

        {message && <p className="text-sm text-blue-700">{message}</p>}

        <button disabled={busy}
          className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white
          hover:bg-blue-700 disabled:opacity-50">
          {busy ? "Saving..." : "Receive Stock"}
        </button>
      </form>
    </AppShell>
  );
}
