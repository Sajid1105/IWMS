
"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/app-shell";
import { createClient } from "@/lib/supabase/browser";

type Batch = {
  id: string;
  part_number: string;
  material_name: string;
  batch_number: string;
  quantity: number;
  base_unit: string;
  rack_code: string;
  row_code: string;
};

export default function DispatchPage() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [batchId, setBatchId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [reference, setReference] = useState("");
  const [remarks, setRemarks] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function loadBatches() {
    const { data, error } = await createClient()
      .from("inventory_view")
      .select("*")
      .gt("quantity", 0)
      .order("part_number");

    if (error) setMessage(error.message);
    else setBatches(data ?? []);
  }

  useEffect(() => {
    loadBatches();
  }, []);

  const selected = batches.find((b) => b.id === batchId);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;

    const amount = Number(quantity);

    if (!Number.isFinite(amount) || amount <= 0 ||
        amount > Number(selected.quantity)) {
      setMessage("Enter a valid quantity not exceeding available stock.");
      return;
    }

    if (!window.confirm(
      `Dispatch ${amount} ${selected.base_unit} of ${selected.part_number}?`
    )) return;

    setBusy(true);
    setMessage("");

    const { error } = await createClient().rpc("dispatch_batch", {
      p_batch_id: batchId,
      p_quantity: amount,
      p_delivery_reference: reference.trim(),
      p_remarks: remarks.trim() || null,
    });

    setBusy(false);

    if (error) {
      setMessage(error.message);
    } else {
      setMessage("Dispatch recorded successfully.");
      setBatchId("");
      setQuantity("");
      setReference("");
      setRemarks("");
      await loadBatches();
    }
  }

  return (
    <AppShell>
      <h1 className="text-2xl font-bold">Dispatch Stock</h1>
      <p className="mb-6 mt-1 text-sm text-slate-500">
        Select a batch and record a full or partial dispatch.
      </p>

      <form onSubmit={submit}
        className="max-w-2xl space-y-5 rounded-xl border bg-white p-6">
        <label className="block text-sm font-medium">
          Select inventory batch
          <select required value={batchId}
            onChange={(e) => setBatchId(e.target.value)}
            className="mt-2 w-full rounded-lg border bg-white p-3">
            <option value="">Select batch</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.part_number} | {b.batch_number} | {b.rack_code}/{b.row_code}
              </option>
            ))}
          </select>
        </label>

        {selected && (
          <div className="rounded-lg bg-blue-50 p-4 text-sm text-blue-900">
            <p><b>Material:</b> {selected.material_name}</p>
            <p><b>Available:</b> {selected.quantity} {selected.base_unit}</p>
            <p><b>Location:</b> {selected.rack_code}/{selected.row_code}</p>
          </div>
        )}

        <label className="block text-sm font-medium">
          Dispatch Quantity
          <input required type="number" min="0.001" step="0.001"
            max={selected?.quantity}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className="mt-2 w-full rounded-lg border p-3" />
        </label>

        <label className="block text-sm font-medium">
          Delivery Reference
          <input required value={reference}
            onChange={(e) => setReference(e.target.value)}
            className="mt-2 w-full rounded-lg border p-3" />
        </label>

        <label className="block text-sm font-medium">
          Remarks
          <textarea value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            className="mt-2 w-full rounded-lg border p-3" />
        </label>

        {message && <p className="text-sm text-blue-700">{message}</p>}

        <button disabled={busy || !selected}
          className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white
          disabled:opacity-50">
          {busy ? "Processing..." : "Confirm Dispatch"}
        </button>
      </form>
    </AppShell>
  );
}
