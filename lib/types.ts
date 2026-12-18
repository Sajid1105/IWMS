export type EmployeeRole = "admin" | "warehouse";

export const ALLOWED_RACKS = ["A", "B", "C", "D"] as const;
export type AllowedRackCode = (typeof ALLOWED_RACKS)[number];

export const PLANTS = ["M4", "M5", "M6"] as const;
export type PlantCode = (typeof PLANTS)[number];

export function isAllowedRackCode(code: string | null | undefined): boolean {
  if (!code) return false;
  return (ALLOWED_RACKS as readonly string[]).includes(code.trim().toUpperCase());
}

export function formatLocation(
  rackCode?: string | null,
  rowCode?: string | null,
  columnCode?: string | null
): string {
  const parts = [
    rackCode ? `Rack ${rackCode}` : null,
    rowCode || null,
    columnCode || null,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(" / ") : "—";
}

export function formatDateShort(value?: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export type Rack = {
  id: string;
  rack_code: string;
  description?: string | null;
  active: boolean;
  created_at?: string;
};

export type RackLocation = {
  id: string;
  rack_id: string;
  row_code: string;
  column_code: string;
  active: boolean;
  created_at?: string;
};

export type InventoryItem = {
  id: string;
  material_name: string;
  part_number: string;
  customer_code: string | null;
  batch_number: string;
  quantity: number;
  base_unit: string;
  production_date: string | null;
  plant: string | null;
  rack_code: string;
  row_code: string;
  column_code: string;
  received_at: string | null;
  remarks: string | null;
};

export type MovementRecord = {
  id: string;
  movement_type: "IN" | "OUT" | "ADJUSTMENT" | "TRANSFER_IN" | "TRANSFER_OUT" | string;
  quantity_delta: number;
  quantity_before: number;
  quantity_after: number;
  created_at: string;
  actor_name: string;
  part_number: string;
  batch_number: string;
  material_name?: string | null;
  customer_code?: string | null;
  base_unit?: string | null;
  production_date?: string | null;
  plant?: string | null;
  rack_code?: string | null;
  row_code?: string | null;
  column_code?: string | null;
  note?: string | null;
};

export type EmployeeProfile = {
  id: string;
  full_name: string;
  role: EmployeeRole;
  active: boolean;
  created_at: string;
};

export type ReceiveStockV2Input = {
  p_part_number: string;
  p_customer_code: string;
  p_part_description: string;
  p_quantity: number;
  p_production_date: string;
  p_plant: string | null;
  p_rack_code: string;
  p_row_code: string;
  p_column_code: string;
};

export type DispatchInput = {
  p_batch_id: string;
  p_quantity: number;
  p_delivery_reference: string;
  p_remarks: string | null;
};
