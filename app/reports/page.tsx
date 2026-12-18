"use client";

import { useState } from "react";
import { Download, FileSpreadsheet, History, CheckCircle2, AlertCircle } from "lucide-react";
import AppShell from "@/components/app-shell";
import { createClient } from "@/lib/supabase/browser";
import {
  ALLOWED_RACKS,
  PLANTS,
  isAllowedRackCode,
  type InventoryItem,
} from "@/lib/types";

function downloadCsv(filename: string, headers: string[], rows: unknown[][]) {
  const escape = (value: unknown) =>
    `"${String(value ?? "").replaceAll('"', '""')}"`;

  const csv = [
    headers.map(escape).join(","),
    ...rows.map((r) => r.map(escape).join(",")),
  ].join("\n");

  const url = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8;" })
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export default function ReportsPage() {
  const [rackFilter, setRackFilter] = useState("ALL");
  const [plantFilter, setPlantFilter] = useState("ALL");
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error" | "">("");
  const [busy, setBusy] = useState<"" | "inventory" | "history">("");

  async function exportInventory() {
    setBusy("inventory");
    setMessage("");
    setMessageType("");

    const { data, error } = await createClient()
      .from("inventory_view")
      .select("*")
      .order("part_number");

    setBusy("");

    if (error) {
      setMessage(error.message);
      setMessageType("error");
      return;
    }

    const filtered = ((data ?? []) as InventoryItem[]).filter((item) => {
      if (!isAllowedRackCode(item.rack_code)) return false;
      if (rackFilter !== "ALL" && item.rack_code.toUpperCase() !== rackFilter) {
        return false;
      }
      if (plantFilter !== "ALL" && (item.plant || "") !== plantFilter) {
        return false;
      }
      return true;
    });

    if (!filtered.length) {
      setMessage("No matching inventory records in Racks A–D to export.");
      setMessageType("error");
      return;
    }

    const headers = [
      "Part Number",
      "Customer Code",
      "Part Description",
      "Quantity",
      "Unit",
      "Production Date",
      "Plant",
      "Rack",
      "Row",
      "Column",
      "Batch Number",
      "Received At",
      "Remarks",
    ];

    const rows = filtered.map((item) => [
      item.part_number,
      item.customer_code ?? "",
      item.material_name,
      item.quantity,
      item.base_unit,
      item.production_date ?? "",
      item.plant ?? "",
      item.rack_code,
      item.row_code,
      item.column_code,
      item.batch_number,
      item.received_at ?? "",
      item.remarks ?? "",
    ]);

    downloadCsv("indus-inventory-report.csv", headers, rows);
    setMessage(`Exported ${filtered.length} inventory records.`);
    setMessageType("success");
  }

  async function exportHistory() {
    setBusy("history");
    setMessage("");
    setMessageType("");

    const { data, error } = await createClient()
      .from("movement_history_view")
      .select("*")
      .order("created_at", { ascending: false });

    setBusy("");

    if (error) {
      setMessage(error.message);
      setMessageType("error");
      return;
    }

    if (!data?.length) {
      setMessage("No movement history records to export.");
      setMessageType("error");
      return;
    }

    const headers = [
      "Date",
      "Movement Type",
      "Part Number",
      "Batch Number",
      "Qty Before",
      "Qty Change",
      "Qty After",
      "Employee",
    ];

    const rows = data.map((m: any) => [
      m.created_at,
      m.movement_type,
      m.part_number,
      m.batch_number,
      m.quantity_before,
      m.quantity_delta,
      m.quantity_after,
      m.actor_name,
    ]);

    downloadCsv("indus-movement-history.csv", headers, rows);
    setMessage(`Exported ${data.length} movement records.`);
    setMessageType("success");
  }

  return (
    <AppShell>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Reports
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Export warehouse inventory (Racks A–D) and movement audit logs to CSV.
        </p>
      </div>

      {message && (
        <div
          className={`mb-5 flex items-start gap-2.5 rounded-xl border p-3.5 text-sm font-medium ${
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

      <div className="grid gap-5 md:grid-cols-2">
        {/* Inventory CSV Card */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div>
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <FileSpreadsheet size={20} />
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              Current Inventory Report
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Includes Part Number, Customer Code, Part Description, Quantity,
              Production Date, Plant, Rack/Row/Column, and Batch Number.
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Rack Filter
                </label>
                <select
                  value={rackFilter}
                  onChange={(e) => setRackFilter(e.target.value)}
                  className="field mt-1.5"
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
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Plant Filter
                </label>
                <select
                  value={plantFilter}
                  onChange={(e) => setPlantFilter(e.target.value)}
                  className="field mt-1.5"
                >
                  <option value="ALL">All Plants</option>
                  {PLANTS.map((p) => (
                    <option key={p} value={p}>
                      Plant {p}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <button
            onClick={exportInventory}
            disabled={busy === "inventory"}
            className="primary mt-6 w-full py-3"
          >
            <Download size={17} />
            <span>
              {busy === "inventory"
                ? "Exporting..."
                : "Export Inventory CSV"}
            </span>
          </button>
        </div>

        {/* Movement History CSV Card */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div>
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <History size={20} />
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              Movement History Report
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Download the complete ledger of stock receipts (IN), dispatches
              (OUT), adjustments, and actor timestamps.
            </p>
          </div>

          <button
            onClick={exportHistory}
            disabled={busy === "history"}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <Download size={17} />
            <span>
              {busy === "history"
                ? "Exporting..."
                : "Export Movement History CSV"}
            </span>
          </button>
        </div>
      </div>
    </AppShell>
  );
}
