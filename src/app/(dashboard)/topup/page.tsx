import Link from "next/link";
import {
  Smartphone,
  Wifi,
  Gamepad2,
  Zap,
  CreditCard,
} from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Top Up" };

const CATEGORIES = [
  {
    href: "/topup/pulsa",
    icon: Smartphone,
    label: "Pulsa",
    desc: "Semua operator GSM/CDMA.",
  },
  {
    href: "/topup/paket-data",
    icon: Wifi,
    label: "Paket Data",
    desc: "Internet harian, mingguan, bulanan.",
  },
  {
    href: "/topup/game",
    icon: Gamepad2,
    label: "Voucher Game",
    desc: "Diamond, UC, voucher favoritmu.",
  },
  {
    href: "/topup/pln",
    icon: Zap,
    label: "Token PLN",
    desc: "Listrik prabayar.",
  },
  {
    href: "/topup/emoney",
    icon: CreditCard,
    label: "E-Money",
    desc: "OVO, DANA, GoPay, ShopeePay.",
  },
];

export default function TopupHubPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Top Up</h1>
        <p className="text-sm text-muted-foreground">
          Pilih kategori untuk memulai transaksi.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {CATEGORIES.map((c) => (
          <Link
            key={c.href}
            href={c.href}
            className="card-premium group flex items-center gap-4 p-5 transition-all hover:-translate-y-0.5 hover:border-primary/40"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground">
              <c.icon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold">{c.label}</p>
              <p className="text-xs text-muted-foreground">{c.desc}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
