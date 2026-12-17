
"use client";

import { useState } from "react";
import AppShell from "@/components/app-shell";
import { createClient } from "@/lib/supabase/browser";

export default function ReportsPage() {
  const [message, setMessage] = useState("");

  async function exportInventory() {
    const { data, error } = await createClient()
      .from("inventory_view")
      .select("*");

    if (error) {
      setMessage(error.message);
      return;
    }

    if (!data?.length) {
      setMessage("There is no inventory data to export.");
      return;
    }

    const columns = Object.keys(data[0]);
    const escape = (value: unknown) =>
      `"${String(value ?? "").replaceAll('"', '""')}"`;

    const csv = [
      columns.map(escape).join(","),
      ...data.map((row) => columns.map((key) => escape(row[key])).join(",")),
    ].join("\n");

    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8;" })
    );

    const link = document.createElement("a");
    link.href = url;
    link.download = "indus-inventory-report.csv";
    link.click();
    URL.revokeObjectURL(url);
    setMessage("Inventory report exported.");
  }

  return (
    <AppShell>
      <h1 className="text-2xl font-bold">Reports</h1>
      <p className="mb-6 mt-1 text-sm text-slate-500">
        Export warehouse inventory data.
      </p>

      <div className="max-w-xl rounded-xl border bg-white p-6">
        <h2 className="font-semibold">Inventory Report</h2>
        <p className="my-2 text-sm text-slate-500">
          Download current inventory, batch quantities and rack locations.
        </p>
        <button onClick={exportInventory}
          className="mt-3 rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white">
          Export Inventory CSV
        </button>
        {message && <p className="mt-4 text-sm text-blue-700">{message}</p>}
      </div>
    </AppShell>
  );
}
