export type EmployeeRole = "admin" | "warehouse";
export type InventoryBatch = {
  id: string; material_name: string; part_number: string;
  batch_number: string; quantity: number; base_unit: string;
  rack_code: string; row_code: string;
};
export type ReceiveStockInput = {
  p_part_number: string; p_material_name: string; p_description: string | null;
  p_batch_number: string; p_quantity: number; p_unit: string;
  p_rack_code: string; p_row_code: string; p_remarks: string | null;
};
export type DispatchInput = {
  p_batch_id: string; p_quantity: number;
  p_delivery_reference: string; p_remarks: string | null;
};
