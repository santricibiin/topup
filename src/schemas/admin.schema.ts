import { z } from "zod";

/**
 * Admin-side validation schemas.
 */

export const updateProductSchema = z.object({
  id: z.string().cuid(),
  sellPrice: z
    .number({ invalid_type_error: "Harga jual harus angka" })
    .positive("Harga jual harus lebih dari 0"),
  status: z.enum(["ACTIVE", "INACTIVE", "MAINTENANCE"]),
  isFlashSale: z.boolean().optional(),
  sortOrder: z.number().int().min(0).max(9999).optional(),
});

export const adjustBalanceSchema = z.object({
  userId: z.string().cuid(),
  amount: z
    .number({ invalid_type_error: "Jumlah harus angka" })
    .refine((v) => v !== 0, "Jumlah tidak boleh 0"),
  description: z.string().min(3).max(200),
});

export const updateUserStatusSchema = z.object({
  userId: z.string().cuid(),
  status: z.enum(["ACTIVE", "SUSPENDED", "BANNED"]),
});

export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type AdjustBalanceInput = z.infer<typeof adjustBalanceSchema>;
export type UpdateUserStatusInput = z.infer<typeof updateUserStatusSchema>;
