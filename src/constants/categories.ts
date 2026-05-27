/**
 * Map URL category slug -> Prisma ProductCategory enum value.
 */
import type { ProductCategory } from "@prisma/client";

export const CATEGORY_MAP: Record<string, { enum: ProductCategory; label: string; description: string; placeholder: string; inputLabel: string; needsServerId?: boolean }> = {
  pulsa: {
    enum: "PULSA",
    label: "Pulsa",
    description: "Top up pulsa untuk semua operator GSM/CDMA.",
    placeholder: "08123456789",
    inputLabel: "Nomor HP",
  },
  "paket-data": {
    enum: "PAKET_DATA",
    label: "Paket Data",
    description: "Aktifkan paket internet harian, mingguan, atau bulanan.",
    placeholder: "08123456789",
    inputLabel: "Nomor HP",
  },
  game: {
    enum: "GAME",
    label: "Voucher Game",
    description: "Top up diamond, UC, voucher game favoritmu.",
    placeholder: "User ID",
    inputLabel: "User ID",
    needsServerId: true,
  },
  pln: {
    enum: "PLN",
    label: "Token PLN",
    description: "Beli token listrik prabayar PLN.",
    placeholder: "11 atau 12 digit ID Pelanggan",
    inputLabel: "ID Pelanggan / Nomor Meter",
  },
  emoney: {
    enum: "EMONEY",
    label: "E-Money",
    description: "Top up saldo OVO, DANA, GoPay, ShopeePay, dan lainnya.",
    placeholder: "Nomor HP terdaftar",
    inputLabel: "Nomor HP",
  },
};

export function resolveCategorySlug(slug: string) {
  return CATEGORY_MAP[slug] ?? null;
}
