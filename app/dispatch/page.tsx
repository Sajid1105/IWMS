"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Truck,
  Search,
  CheckCircle2,
  AlertCircle,
  Package,
  MapPin,
  X,
} from "lucide-react";
import AppShell from "@/components/app-shell";
import { createClient } from "@/lib/supabase/browser";
import {
  ALLOWED_RACKS,
  formatDateShort,
  formatLocation,
  isAllowedRackCode,
  type InventoryItem,
} from "@/lib/types";
import { dispatchStockSchema } from "@/lib/validation";

export default function DispatchPage() {
  const [batches, setBatches] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [rackFilter, setRackFilter] = useState<string>("ALL");

  const [batchId, setBatchId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [reference, setReference] = useState("");
  const [remarks, setRemarks] = useState("");

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error" | "">("");
  const [busy, setBusy] = useState(false);

  async function loadBatches() {
    setLoading(true);
    const { data, error } = await createClient()
      .from("inventory_view")
      .select("*")
      .gt("quantity", 0)
      .order("part_number");

    if (error) {
      setMessage(error.message);
      setMessageType("error");
    } else {
      const allowed = ((data ?? []) as InventoryItem[]).filter((b) =>
        isAllowedRackCode(b.rack_code)
      );
      setBatches(allowed);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadBatches();
  }, []);

  const filteredBatches = useMemo(() => {
    const q = search.trim().toLowerCase();
    return batches.filter((b) => {
      if (rackFilter !== "ALL" && b.rack_code.toUpperCase() !== rackFilter) {
        return false;
      }
      if (!q) return true;
      return [
        b.part_number,
        b.customer_code ?? "",
        b.material_name,
        b.batch_number,
        b.plant ?? "",
        b.rack_code,
        b.row_code,
        b.column_code,
      ].some((v) => v.toLowerCase().includes(q));
    });
  }, [batches, search, rackFilter]);

  const selected = batches.find((b) => b.id === batchId);

  function handlePreSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    setMessageType("");

    if (!selected) {
      setMessage("Please select an inventory batch.");
      setMessageType("error");
      return;
    }

    const parsed = dispatchStockSchema.safeParse({
      batchId,
      quantity,
      deliveryReference: reference,
      remarks,
    });

    if (!parsed.success) {
      setMessage(
        parsed.error.issues[0]?.message ?? "Please check your dispatch details."
      );
      setMessageType("error");
      return;
    }

    if (parsed.data.quantity > Number(selected.quantity)) {
      setMessage(
        `Insufficient stock: available ${selected.quantity} ${selected.base_unit}, requested ${parsed.data.quantity}.`
      );
      setMessageType("error");
      return;
    }

    setConfirmOpen(true);
  }

  async function executeDispatch() {
    if (!selected) return;
    const amount = Number(quantity);

    setConfirmOpen(false);
    setBusy(true);
    setMessage("");
    setMessageType("");

    const { error } = await createClient().rpc("dispatch_batch", {
      p_batch_id: batchId,
      p_quantity: amount,
      p_delivery_reference: reference.trim(),
      p_remarks: remarks.trim() || null,
    });

    setBusy(false);

    if (error) {
      setMessage(error.message);
      setMessageType("error");
    } else {
      setMessage(
        `Dispatched ${amount} ${selected.base_unit} of ${selected.part_number} (${formatLocation(
          selected.rack_code,
          selected.row_code,
          selected.column_code
        )}).`
      );
      setMessageType("success");
      setBatchId("");
      setQuantity("");
      setReference("");
      setRemarks("");
      await loadBatches();
    }
  }

  return (
    <AppShell>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Dispatch Stock
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Select a batch from Racks A–D and record a full or partial dispatch.
        </p>
      </div>

      <form
        onSubmit={handlePreSubmit}
        className="max-w-4xl space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"
      >
        {/* BATCH SELECTION */}
        <section>
          <div className="mb-4 flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Package size={18} />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Select Inventory Batch
              </h2>
              <p className="text-xs text-slate-500">
                Filter by rack or search by part number, customer code, or batch
              </p>
            </div>
          </div>

          <div className="mb-4 grid gap-3 sm:grid-cols-3">
            <div className="relative sm:col-span-2">
              <Search
                size={17}
                className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search part no., customer code, description, batch..."
                className="field pl-10"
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
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700">
              Inventory Batch *
            </label>
            <select
              required
              value={batchId}
              disabled={loading}
              onChange={(e) => setBatchId(e.target.value)}
              className="field mt-1.5"
            >
              <option value="">
                {loading
                  ? "Loading available batches..."
                  : `Select batch (${filteredBatches.length} available)`}
              </option>
              {filteredBatches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.part_number} | {b.customer_code || "No Cust"} |{" "}
                  {b.quantity} {b.base_unit} | Rack {b.rack_code}/{b.row_code}/
                  {b.column_code}
                </option>
              ))}
            </select>
          </div>

          {selected && (
            <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50/70 p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-blue-200/60 pb-2.5">
                <div>
                  <span className="font-mono text-sm font-bold text-blue-950">
                    {selected.part_number}
                  </span>
                  <span className="ml-2 rounded-full bg-blue-100 px-2.5 py-0.5 font-mono text-xs font-semibold text-blue-800">
                    {selected.customer_code || "—"}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 font-mono text-xs font-bold text-blue-900 shadow-xs">
                  <MapPin size={13} className="text-blue-600" />
                  {formatLocation(
                    selected.rack_code,
                    selected.row_code,
                    selected.column_code
                  )}
                </span>
              </div>

              <div className="grid gap-3 text-sm sm:grid-cols-2 md:grid-cols-4">
                <div className="sm:col-span-2">
                  <p className="text-xs font-medium text-blue-700">
                    Part Description
                  </p>
                  <p className="font-semibold text-slate-900">
                    {selected.material_name}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-blue-700">
                    Available Stock
                  </p>
                  <p className="font-bold text-slate-900 tabular-nums">
                    {selected.quantity} {selected.base_unit}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-blue-700">Plant</p>
                  <p className="font-semibold text-slate-900">
                    {selected.plant || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-blue-700">
                    Production Date
                  </p>
                  <p className="font-semibold text-slate-900">
                    {formatDateShort(selected.production_date)}
                  </p>
                </div>
                <div className="sm:col-span-2">
                  <p className="text-xs font-medium text-blue-700">
                    Batch Number
                  </p>
                  <p className="font-mono text-xs font-semibold text-slate-800">
                    {selected.batch_number}
                  </p>
                </div>
              </div>
            </div>
          )}
        </section>

        <div className="border-t border-slate-100" />

        {/* DISPATCH DETAILS */}
        <section>
          <div className="mb-4 flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <Truck size={18} />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Dispatch Details
              </h2>
              <p className="text-xs text-slate-500">
                Enter quantity to dispatch and delivery reference
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <div className="flex items-center justify-between">
                <label className="block text-sm font-semibold text-slate-700">
                  Dispatch Quantity *
                </label>
                {selected && (
                  <button
                    type="button"
                    onClick={() => setQuantity(String(selected.quantity))}
                    className="text-xs font-semibold text-blue-600 hover:underline"
                  >
                    Max ({selected.quantity})
                  </button>
                )}
              </div>
              <input
                required
                type="number"
                inputMode="decimal"
                min="0.001"
                step="0.001"
                max={selected?.quantity}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="Enter quantity"
                className="field mt-1.5 tabular-nums"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">
                Delivery Reference *
              </label>
              <input
                required
                type="text"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="e.g. DN-2026-084 or Vehicle No."
                className="field mt-1.5"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-slate-700">
                Remarks (Optional)
              </label>
              <textarea
                rows={2}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Driver name, customer note, or handling remarks..."
                className="field mt-1.5"
              />
            </div>
          </div>
        </section>

        {message && (
          <div
            role="alert"
            className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-sm font-medium ${
              messageType === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            {messageType === "success" ? (
              <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
            ) : (
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
            )}
            <span>{message}</span>
          </div>
        )}

        <div className="border-t border-slate-100 pt-5">
          <button
            type="submit"
            disabled={busy || !selected}
            className="primary w-full py-3.5 text-base sm:w-auto sm:px-8"
          >
            <Truck size={18} />
            <span>{busy ? "Processing Dispatch..." : "Confirm Dispatch"}</span>
          </button>
        </div>
      </form>

      {/* Confirmation Modal */}
      {confirmOpen && selected && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-4 backdrop-blur-xs sm:items-center">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Confirm Stock Dispatch
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  This will deduct stock and record an immutable OUT movement.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-4 space-y-2 rounded-xl bg-slate-50 p-4 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Part Number</span>
                <span className="font-mono font-semibold text-slate-900">
                  {selected.part_number}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Customer Code</span>
                <span className="font-mono font-semibold text-slate-900">
                  {selected.customer_code || "—"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Location</span>
                <span className="font-mono font-semibold text-slate-900">
                  {formatLocation(
                    selected.rack_code,
                    selected.row_code,
                    selected.column_code
                  )}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Dispatch Qty</span>
                <span className="font-bold text-blue-700 tabular-nums">
                  {quantity} {selected.base_unit}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Delivery Ref</span>
                <span className="font-semibold text-slate-900">
                  {reference}
                </span>
              </div>
            </div>

            <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeDispatch}
                className="primary px-5 py-2.5 text-sm"
              >
                Dispatch Now
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
