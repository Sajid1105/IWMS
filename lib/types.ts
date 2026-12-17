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

// Critical writes must call database RPC, never direct quantity update:
const { data, error } = await supabase.rpc("dispatch_batch", {
  p_batch_id: batchId,
  p_quantity: quantity,
  p_delivery_reference: deliveryReference,
  p_remarks: remarks || null
});
if (error) throw error;