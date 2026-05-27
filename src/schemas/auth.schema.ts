import { z } from "zod";

/**
 * Authentication schemas (Zod) - server-side validation contracts.
 * The same schemas are reused on the client through @hookform/resolvers/zod.
 */

export const loginSchema = z.object({
  identifier: z
    .string({ required_error: "Email atau username wajib diisi" })
    .min(3, "Minimal 3 karakter")
    .max(100, "Maksimal 100 karakter"),
  password: z
    .string({ required_error: "Password wajib diisi" })
    .min(8, "Password minimal 8 karakter")
    .max(72, "Password maksimal 72 karakter"),
});

export const registerSchema = z
  .object({
    name: z
      .string()
      .min(2, "Nama minimal 2 karakter")
      .max(60, "Nama maksimal 60 karakter")
      .regex(/^[\p{L}\s.'-]+$/u, "Nama hanya boleh huruf, spasi, dan tanda baca dasar"),
    username: z
      .string()
      .min(4, "Username minimal 4 karakter")
      .max(20, "Username maksimal 20 karakter")
      .regex(/^[a-z0-9_]+$/, "Username hanya boleh huruf kecil, angka, underscore"),
    email: z.string().email("Format email tidak valid").max(120),
    phone: z
      .string()
      .regex(/^(\+62|62|0)8[1-9][0-9]{6,11}$/, "Nomor HP Indonesia tidak valid")
      .optional()
      .or(z.literal("")),
    password: z
      .string()
      .min(8, "Password minimal 8 karakter")
      .max(72, "Password maksimal 72 karakter")
      .regex(/[A-Z]/, "Password harus mengandung huruf besar")
      .regex(/[a-z]/, "Password harus mengandung huruf kecil")
      .regex(/[0-9]/, "Password harus mengandung angka"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Konfirmasi password tidak sama",
    path: ["confirmPassword"],
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
