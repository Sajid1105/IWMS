"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Warehouse, Plus, RefreshCw, PackagePlus } from "lucide-react";
import AppShell from "@/components/app-shell";
import { createClient } from "@/lib/supabase/browser";
import {
  ALLOWED_RACKS,
  isAllowedRackCode,
  type InventoryItem,
  type Rack,
  type RackLocation,
} from "@/lib/types";

export default function RacksPage() {
  const [racks, setRacks] = useState<Rack[]>([]);
  const [locations, setLocations] = useState<RackLocation[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [activeRackCode, setActiveRackCode] = useState<string>("A");
  const [isAdmin, setIsAdmin] = useState(false);

  const [newRow, setNewRow] = useState("");
  const [newCol, setNewCol] = useState("");
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error" | "">("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  async function load() {
    setLoading(true);
    const db = createClient();

    const [rackRes, locRes, invRes, userRes] = await Promise.all([
      db.from("racks").select("*").eq("active", true).order("rack_code"),
      db
        .from("rack_locations")
        .select("*")
        .eq("active", true)
        .order("row_code")
        .order("column_code"),
      db.from("inventory_view").select("*"),
      db.auth.getUser(),
    ]);

    if (rackRes.error || locRes.error || invRes.error) {
      setMessage(
        rackRes.error?.message ||
          locRes.error?.message ||
          invRes.error?.message ||
          "Could not load rack layout."
      );
      setMessageType("error");
    } else {
      const allowedRacks = ((rackRes.data ?? []) as Rack[]).filter((r) =>
        isAllowedRackCode(r.rack_code)
      );
      const allowedRackIds = new Set(allowedRacks.map((r) => r.id));
      const allowedLocs = ((locRes.data ?? []) as RackLocation[]).filter((l) =>
        allowedRackIds.has(l.rack_id)
      );

      setRacks(allowedRacks);
      setLocations(allowedLocs);
      setInventory(
        ((invRes.data ?? []) as InventoryItem[]).filter((i) =>
          isAllowedRackCode(i.rack_code)
        )
      );

      if (
        allowedRacks.length > 0 &&
        !allowedRacks.some(
          (r) => r.rack_code.toUpperCase() === activeRackCode
        )
      ) {
        setActiveRackCode(allowedRacks[0].rack_code.toUpperCase());
      }
    }

    if (userRes.data.user) {
      const { data: prof } = await db
        .from("employee_profiles")
        .select("role")
        .eq("id", userRes.data.user.id)
        .maybeSingle();
      setIsAdmin(prof?.role === "admin");
    }

    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  const selectedRack = racks.find(
    (r) => r.rack_code.toUpperCase() === activeRackCode
  );

  const rackLocations = useMemo(() => {
    if (!selectedRack) return [];
    return locations.filter((l) => l.rack_id === selectedRack.id);
  }, [locations, selectedRack]);

  const rows = useMemo(
    () =>
      Array.from(new Set(rackLocations.map((l) => l.row_code))).sort((a, b) =>
        a.localeCompare(b, undefined, { numeric: true })
      ),
    [rackLocations]
  );

  const columns = useMemo(
    () =>
      Array.from(new Set(rackLocations.map((l) => l.column_code))).sort(
        (a, b) => a.localeCompare(b, undefined, { numeric: true })
      ),
    [rackLocations]
  );

  // Map "rack|row|col" -> InventoryItem[]
  const occupancyMap = useMemo(() => {
    const map = new Map<string, InventoryItem[]>();
    for (const item of inventory) {
      const key = `${item.rack_code.toUpperCase()}|${item.row_code}|${item.column_code}`;
      const existing = map.get(key) ?? [];
      existing.push(item);
      map.set(key, existing);
    }
    return map;
  }, [inventory]);

  async function addLocation(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedRack) return;

    setMessage("");
    setMessageType("");
    setBusy(true);

    const { error } = await createClient().from("rack_locations").insert({
      rack_id: selectedRack.id,
      row_code: newRow.trim().toUpperCase(),
      column_code: newCol.trim().toUpperCase(),
      active: true,
    });

    setBusy(false);

    if (error) {
      setMessage(error.message);
      setMessageType("error");
    } else {
      setMessage(
        `Added Rack ${selectedRack.rack_code} / ${newRow
          .trim()
          .toUpperCase()} / ${newCol.trim().toUpperCase()}.`
      );
      setMessageType("success");
      setNewRow("");
      setNewCol("");
      load();
    }
  }

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Rack Map (A–D)
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Interactive rows and columns for Racks A, B, C, and D.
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

      {/* Rack Tabs A, B, C, D */}
      <div className="mb-6 grid grid-cols-4 gap-2 sm:inline-flex sm:gap-2">
        {ALLOWED_RACKS.map((code) => {
          const rackObj = racks.find(
            (r) => r.rack_code.toUpperCase() === code
          );
          const count = rackObj
            ? locations.filter((l) => l.rack_id === rackObj.id).length
            : 0;
          const active = activeRackCode === code;

          return (
            <button
              key={code}
              type="button"
              onClick={() => setActiveRackCode(code)}
              className={`flex flex-col items-center justify-center rounded-xl border px-3 py-2.5 text-sm font-bold transition sm:flex-row sm:gap-2 sm:px-5 ${
                active
                  ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Warehouse size={16} />
                Rack {code}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                  active
                    ? "bg-blue-500 text-white"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Admin: Add Row & Column to current Rack */}
      {isAdmin && selectedRack && (
        <form
          onSubmit={addLocation}
          className="mb-6 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-4 sm:items-end"
        >
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
              Add to Rack {selectedRack.rack_code}
            </label>
            <input
              required
              placeholder="Row (e.g. R1)"
              value={newRow}
              onChange={(e) => setNewRow(e.target.value)}
              className="field mt-1.5 font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
              Column
            </label>
            <input
              required
              placeholder="Column (e.g. C1)"
              value={newCol}
              onChange={(e) => setNewCol(e.target.value)}
              className="field mt-1.5 font-mono"
            />
          </div>
          <button
            disabled={busy}
            className="primary h-[46px] px-5 text-sm sm:col-span-2 sm:w-fit"
          >
            <Plus size={17} />
            <span>{busy ? "Adding..." : "Add Row / Column"}</span>
          </button>
        </form>
      )}

      {message && (
        <div
          className={`mb-4 rounded-xl border p-3.5 text-sm font-medium ${
            messageType === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          {message}
        </div>
      )}

      {/* Visual Row x Column Matrix */}
      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading Rack {activeRackCode} layout...
        </div>
      ) : !selectedRack || rackLocations.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          No active rows or columns configured for Rack {activeRackCode}.
        </div>
      ) : (
        <div className="space-y-4">
          {rows.map((rowCode) => (
            <div
              key={rowCode}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
            >
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-mono text-sm font-bold text-slate-900">
                  Rack {activeRackCode} — Row {rowCode}
                </h2>
                <span className="text-xs text-slate-500">
                  {
                    rackLocations.filter((l) => l.row_code === rowCode).length
                  }{" "}
                  columns
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {columns
                  .filter((colCode) =>
                    rackLocations.some(
                      (l) => l.row_code === rowCode && l.column_code === colCode
                    )
                  )
                  .map((colCode) => {
                    const key = `${activeRackCode}|${rowCode}|${colCode}`;
                    const itemsInCell = occupancyMap.get(key) ?? [];
                    const occupied = itemsInCell.length > 0;

                    return (
                      <div
                        key={colCode}
                        className={`flex flex-col justify-between rounded-xl border p-3 transition ${
                          occupied
                            ? "border-blue-200 bg-blue-50/60"
                            : "border-slate-200 bg-slate-50/60"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-mono text-xs font-bold text-slate-900">
                            {rowCode} / {colCode}
                          </span>
                          <span
                            className={`h-2 w-2 rounded-full ${
                              occupied ? "bg-blue-600" : "bg-emerald-500"
                            }`}
                          />
                        </div>

                        {occupied ? (
                          <div className="mt-2 space-y-1">
                            {itemsInCell.slice(0, 2).map((item) => (
                              <div
                                key={item.id}
                                className="rounded-lg bg-white/90 px-2 py-1 text-[11px] shadow-2xs"
                              >
                                <p className="truncate font-mono font-bold text-slate-900">
                                  {item.part_number}
                                </p>
                                <p className="truncate text-slate-500">
                                  {item.quantity} {item.base_unit}
                                  {item.plant ? ` · ${item.plant}` : ""}
                                </p>
                              </div>
                            ))}
                            {itemsInCell.length > 2 && (
                              <p className="text-[10px] font-semibold text-blue-700">
                                +{itemsInCell.length - 2} more batch(es)
                              </p>
                            )}
                          </div>
                        ) : (
                          <Link
                            href={`/receive?rack=${encodeURIComponent(
                              activeRackCode
                            )}&row=${encodeURIComponent(
                              rowCode
                            )}&col=${encodeURIComponent(colCode)}`}
                            className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 hover:underline"
                          >
                            <PackagePlus size={12} />
                            <span>Empty · Receive</span>
                          </Link>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}
