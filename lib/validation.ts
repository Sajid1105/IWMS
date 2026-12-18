import { z } from "zod";
import { ALLOWED_RACKS, PLANTS } from "./types";

export const receiveStockSchema = z.object({
  partNo: z.string().trim().min(1, "Part number is required"),
  customerCode: z.string().trim().min(1, "Customer code is required"),
  partDescription: z.string().trim().min(1, "Part description is required"),
  quantity: z.coerce
    .number()
    .finite("Enter a valid quantity")
    .positive("Quantity must be greater than zero"),
  productionDate: z.string().min(1, "Production date is required"),
  plant: z.union([z.literal(""), z.enum(PLANTS)]).optional(),
  rackCode: z.enum(ALLOWED_RACKS, {
    message: "Select Rack A, B, C, or D",
  }),
  row: z.string().trim().min(1, "Row is required"),
  column: z.string().trim().min(1, "Column is required"),
});

export const dispatchStockSchema = z.object({
  batchId: z.string().uuid("Select a valid inventory batch"),
  quantity: z.coerce
    .number()
    .finite("Enter a valid quantity")
    .positive("Quantity must be greater than zero"),
  deliveryReference: z
    .string()
    .trim()
    .min(1, "Delivery reference is required"),
  remarks: z.string().trim().optional(),
});

export const signUpSchema = z
  .object({
    fullName: z.string().trim().min(2, "Full name must be at least 2 characters"),
    email: z.string().trim().email("Enter a valid email address"),
    password: z.string().min(6, "Password must be at least 6 characters"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });
