"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import {
  PackagePlus,
  MapPin,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
} from "lucide-react";
import AppShell from "@/components/app-shell";
import { createClient } from "@/lib/supabase/browser";
import {
  isAllowedRackCode,
  PLANTS,
  type Rack,
  type RackLocation,
} from "@/lib/types";
import { receiveStockSchema } from "@/lib/validation";

const initialForm = {
  partNo: "",
  customerCode: "",
  partDescription: "",
  quantity: "",
  productionDate: "",
  plant: "",
  rack: "",
  row: "",
  column: "",
};

function ReceiveStockContent() {
  const searchParams = useSearchParams();
  const [form, setForm] = useState(initialForm);
  const [racks, setRacks] = useState<Rack[]>([]);
  const [locations, setLocations] = useState<RackLocation[]>([]);
  const [loadingLocations, setLoadingLocations] = useState(true);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error" | "">("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    async function loadLocations() {
      const db = createClient();

      const [rackResult, locationResult] = await Promise.all([
        db
          .from("racks")
          .select("id,rack_code,description,active")
          .eq("active", true)
          .order("rack_code"),
        db
          .from("rack_locations")
          .select("id,rack_id,row_code,column_code,active")
          .eq("active", true)
          .order("row_code")
          .order("column_code"),
      ]);

      if (rackResult.error || locationResult.error) {
        setMessage(
          rackResult.error?.message ||
            locationResult.error?.message ||
            "Could not load warehouse locations."
        );
        setMessageType("error");
      } else {
        // Strictly allow only Racks A, B, C, D
        const allowedRacks = (rackResult.data ?? []).filter((r) =>
          isAllowedRackCode(r.rack_code)
        );
        const allowedRackIds = new Set(allowedRacks.map((r) => r.id));
        const allowedLocations = (locationResult.data ?? []).filter((l) =>
          allowedRackIds.has(l.rack_id)
        );

        setRacks(allowedRacks);
        setLocations(allowedLocations);

        // Pre-fill from URL query (?rack=A&row=R1&col=C1) if provided
        const qRack = searchParams.get("rack")?.toUpperCase();
        const qRow = searchParams.get("row");
        const qCol = searchParams.get("col");
        if (qRack) {
          const matchedRack = allowedRacks.find(
            (r) => r.rack_code.toUpperCase() === qRack
          );
          if (matchedRack) {
            setForm((old) => ({
              ...old,
              rack: matchedRack.id,
              row: qRow ?? "",
              column: qCol ?? "",
            }));
          }
        }
      }

      setLoadingLocations(false);
    }

    loadLocations();
  }, [searchParams]);

  const availableRows = Array.from(
    new Set(
      locations
        .filter((location) => location.rack_id === form.rack)
        .map((location) => location.row_code)
    )
  ).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  const availableColumns = Array.from(
    new Set(
      locations
        .filter(
          (location) =>
            location.rack_id === form.rack && location.row_code === form.row
        )
        .map((location) => location.column_code)
    )
  ).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  function update(key: keyof typeof initialForm, value: string) {
    setForm((old) => ({
      ...old,
      [key]: value,
    }));
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");
    setMessageType("");

    const selectedRack = racks.find((rack) => rack.id === form.rack);
    const parsed = receiveStockSchema.safeParse({
      partNo: form.partNo,
      customerCode: form.customerCode,
      partDescription: form.partDescription,
      quantity: form.quantity,
      productionDate: form.productionDate,
      plant: form.plant,
      rackCode: selectedRack?.rack_code.toUpperCase(),
      row: form.row,
      column: form.column,
    });

    if (!parsed.success) {
      setMessage(
        parsed.error.issues[0]?.message ?? "Please complete all required fields."
      );
      setMessageType("error");
      return;
    }

    if (
      !locations.some(
        (location) =>
          location.rack_id === form.rack &&
          location.row_code === form.row &&
          location.column_code === form.column
      )
    ) {
      setMessage("The selected storage position is invalid.");
      setMessageType("error");
      return;
    }

    setBusy(true);
    try {
      const db = createClient();
      const { error } = await db.rpc("receive_stock_v2", {
        p_part_number: parsed.data.partNo,
        p_customer_code: parsed.data.customerCode,
        p_part_description: parsed.data.partDescription,
        p_quantity: parsed.data.quantity,
        p_production_date: parsed.data.productionDate,
        p_plant: parsed.data.plant || null,
        p_rack_code: selectedRack!.rack_code,
        p_row_code: parsed.data.row,
        p_column_code: parsed.data.column,
      });

      if (error) {
        setMessage(error.message);
        setMessageType("error");
      } else {
        setMessage(
          `Received ${parsed.data.quantity} PCS of ${parsed.data.partNo} into Rack ${selectedRack!.rack_code} / ${parsed.data.row} / ${parsed.data.column}.`
        );
        setMessageType("success");
        setForm(initialForm);
      }
    } catch {
      setMessage("Something went wrong. Please try again.");
      setMessageType("error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Receive Stock
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Record incoming materials and assign their exact Rack A–D storage
          position.
        </p>
      </div>

      <form
        onSubmit={submit}
        className="max-w-4xl space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"
      >
        {/* MATERIAL INFORMATION */}
        <section>
          <div className="mb-4 flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <PackagePlus size={18} />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Material Information
              </h2>
              <p className="text-xs text-slate-500">
                Part details, customer code, quantity, and production batch info
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-semibold text-slate-700">
                Part Number *
              </label>
              <input
                required
                type="text"
                value={form.partNo}
                onChange={(e) => update("partNo", e.target.value)}
                placeholder="e.g. PN-10492"
                className="field mt-1.5 font-mono"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">
                Customer Code *
              </label>
              <input
                required
                type="text"
                value={form.customerCode}
                onChange={(e) => update("customerCode", e.target.value)}
                placeholder="e.g. CUST-01"
                className="field mt-1.5 font-mono"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-slate-700">
                Part Description *
              </label>
              <textarea
                required
                rows={2}
                value={form.partDescription}
                onChange={(e) => update("partDescription", e.target.value)}
                placeholder="Enter part description"
                className="field mt-1.5"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">
                Quantity *
              </label>
              <input
                required
                type="number"
                inputMode="decimal"
                min="0.001"
                step="0.001"
                value={form.quantity}
                onChange={(e) => update("quantity", e.target.value)}
                placeholder="Enter quantity"
                className="field mt-1.5 tabular-nums"
              />
              <span className="mt-1 block text-xs text-slate-500">
                Existing material unit is retained. New materials default to
                PCS.
              </span>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">
                Production Date *
              </label>
              <input
                required
                type="date"
                max={new Date().toLocaleDateString("en-CA")}
                value={form.productionDate}
                onChange={(e) => update("productionDate", e.target.value)}
                className="field mt-1.5"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-slate-700">
                Plant
              </label>
              <select
                value={form.plant}
                onChange={(e) => update("plant", e.target.value)}
                className="field mt-1.5"
              >
                <option value="">No plant selected (Optional)</option>
                {PLANTS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        <div className="border-t border-slate-100" />

        {/* WAREHOUSE LOCATION */}
        <section>
          <div className="mb-4 flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <MapPin size={18} />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Warehouse Location (Racks A–D)
              </h2>
              <p className="text-xs text-slate-500">
                Select the exact Rack, Row, and Column where this stock will be
                stored
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-sm font-semibold text-slate-700">
                Rack *
              </label>
              <select
                required
                value={form.rack}
                disabled={loadingLocations}
                onChange={(e) => {
                  setForm((old) => ({
                    ...old,
                    rack: e.target.value,
                    row: "",
                    column: "",
                  }));
                }}
                className="field mt-1.5"
              >
                <option value="">
                  {loadingLocations ? "Loading racks..." : "Select rack"}
                </option>
                {racks.map((rack) => (
                  <option key={rack.id} value={rack.id}>
                    Rack {rack.rack_code}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">
                Row *
              </label>
              <select
                required
                value={form.row}
                disabled={!form.rack}
                onChange={(e) => {
                  setForm((old) => ({
                    ...old,
                    row: e.target.value,
                    column: "",
                  }));
                }}
                className="field mt-1.5"
              >
                <option value="">Select row</option>
                {availableRows.map((row) => (
                  <option key={row} value={row}>
                    {row}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">
                Column *
              </label>
              <select
                required
                value={form.column}
                disabled={!form.rack || !form.row}
                onChange={(e) => update("column", e.target.value)}
                className="field mt-1.5"
              >
                <option value="">Select column</option>
                {availableColumns.map((column) => (
                  <option key={column} value={column}>
                    {column}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {form.rack && form.row && form.column && (
            <div className="mt-4 flex items-center justify-between rounded-xl border border-blue-200 bg-blue-50/80 p-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                  Selected Storage Position
                </p>
                <p className="mt-0.5 font-mono text-lg font-bold text-blue-950">
                  Rack {racks.find((r) => r.id === form.rack)?.rack_code} /{" "}
                  {form.row} / {form.column}
                </p>
              </div>
              <MapPin className="text-blue-600" size={24} />
            </div>
          )}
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

        <div className="flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row">
          <button
            type="submit"
            disabled={busy || loadingLocations}
            className="primary w-full py-3.5 text-base sm:w-auto sm:px-8"
          >
            {busy ? "Receiving Stock..." : "Receive Stock"}
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setForm(initialForm);
              setMessage("");
              setMessageType("");
            }}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 sm:w-auto"
          >
            <RotateCcw size={16} />
            Clear Form
          </button>
        </div>

        <p className="text-xs text-slate-500">
          * Required fields. Batch numbers are generated automatically when stock
          is received.
        </p>
      </form>
    </>
  );
}

export default function ReceivePage() {
  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
            Loading receive stock form...
          </div>
        }
      >
        <ReceiveStockContent />
      </Suspense>
    </AppShell>
  );
}
