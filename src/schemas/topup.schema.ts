import { z } from "zod";

/**
 * Topup-related Zod schemas. Used by API routes and React Hook Form.
 */

export const topupOrderSchema = z.object({
  productId: z
    .string({ required_error: "Produk wajib dipilih" })
    .cuid("Product ID tidak valid"),
  destination: z
    .string({ required_error: "Nomor tujuan wajib diisi" })
    .min(3, "Minimal 3 karakter")
    .max(40, "Maksimal 40 karakter")
    .regex(/^[a-zA-Z0-9]+$/, "Hanya huruf dan angka"),
  // For game accounts that need server / zone id
  serverId: z
    .string()
    .max(20)
    .regex(/^[a-zA-Z0-9]*$/, "Hanya huruf dan angka")
    .optional()
    .or(z.literal("")),
  paymentMethod: z.enum(["BALANCE", "DUITKU"], {
    required_error: "Metode pembayaran wajib dipilih",
  }),
  // Specific Duitku payment channel (VC, BC, OV, QR, etc).
  duitkuChannel: z.string().max(10).optional(),
});

export const checkStatusSchema = z.object({
  invoiceNumber: z
    .string()
    .min(5, "Invoice tidak valid")
    .max(40, "Invoice terlalu panjang"),
});

export type TopupOrderInput = z.infer<typeof topupOrderSchema>;
export type CheckStatusInput = z.infer<typeof checkStatusSchema>;
