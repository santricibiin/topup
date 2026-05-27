import type { Metadata } from "next";
import Link from "next/link";
import {
  Smartphone,
  Wifi,
  Gamepad2,
  Zap,
  CreditCard,
  Tv,
  Ticket,
  CircleDollarSign,
  Wallet,
  ArrowRight,
  Receipt,
  CheckCircle2,
  Clock,
  XCircle,
} from "lucide-react";
import { auth } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { formatIDR, formatDate } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Beranda" };

// Order Kuota-style category tiles - large, visual, the main entry point.
const CATEGORIES = [
  {
    href: "/topup/pulsa",
    icon: Smartphone,
    label: "Pulsa",
    desc: "Semua operator",
    accent: "from-blue-500/15 to-blue-500/5 text-blue-500",
  },
  {
    href: "/topup/paket-data",
    icon: Wifi,
    label: "Paket Data",
    desc: "Internet harian/bulanan",
    accent: "from-emerald-500/15 to-emerald-500/5 text-emerald-500",
  },
  {
    href: "/topup/game",
    icon: Gamepad2,
    label: "Voucher Game",
    desc: "ML, FF, PUBG, Genshin",
    accent: "from-violet-500/15 to-violet-500/5 text-violet-500",
  },
  {
    href: "/topup/pln",
    icon: Zap,
    label: "Token PLN",
    desc: "Listrik prabayar",
    accent: "from-amber-500/15 to-amber-500/5 text-amber-500",
  },
  {
    href: "/topup/emoney",
    icon: CreditCard,
    label: "E-Money",
    desc: "OVO, DANA, GoPay",
    accent: "from-rose-500/15 to-rose-500/5 text-rose-500",
  },
  {
    href: "/topup/voucher",
    icon: Ticket,
    label: "Voucher",
    desc: "Steam, Google Play",
    accent: "from-orange-500/15 to-orange-500/5 text-orange-500",
  },
  {
    href: "/topup/streaming",
    icon: Tv,
    label: "Streaming",
    desc: "Netflix, Vidio",
    accent: "from-pink-500/15 to-pink-500/5 text-pink-500",
  },
  {
    href: "/topup/ppob",
    icon: CircleDollarSign,
    label: "PPOB",
    desc: "PDAM, BPJS, internet",
    accent: "from-cyan-500/15 to-cyan-500/5 text-cyan-500",
  },
];

function statusBadge(status: string) {
  switch (status) {
    case "SUCCESS":
      return (
        <Badge variant="success">
          <CheckCircle2 className="mr-1 h-3 w-3" /> Berhasil
        </Badge>
      );
    case "FAILED":
    case "EXPIRED":
    case "CANCELLED":
      return (
        <Badge variant="destructive">
          <XCircle className="mr-1 h-3 w-3" />
          {status === "FAILED"
            ? "Gagal"
            : status === "EXPIRED"
              ? "Kedaluwarsa"
              : "Dibatalkan"}
        </Badge>
      );
    case "REFUNDED":
      return <Badge variant="warning">Refund</Badge>;
    default:
      return (
        <Badge variant="secondary">
          <Clock className="mr-1 h-3 w-3" /> Diproses
        </Badge>
      );
  }
}

export default async function DashboardPage() {
  const session = await auth();
  const userId = session!.user.id;

  const [balance, recent] = await Promise.all([
    prisma.balance.findUnique({
      where: { userId },
      select: { amount: true },
    }),
    prisma.transaction.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        invoiceNumber: true,
        productName: true,
        destination: true,
        amount: true,
        status: true,
        createdAt: true,
      },
    }),
  ]);

  const firstName = session!.user.name?.split(" ")[0];

  return (
    <div className="space-y-6">
      {/* HERO BALANCE CARD - prominent, like Order Kuota top banner */}
      <div className="relative overflow-hidden rounded-2xl bg-primary p-6 text-primary-foreground shadow-[0_8px_30px_-8px_hsl(var(--primary)/0.6)]">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            background:
              "radial-gradient(40% 60% at 90% 0%, rgba(255,255,255,0.18), transparent 60%)",
          }}
        />
        <div className="relative flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs uppercase tracking-wider opacity-80">
              Halo, {firstName}
            </p>
            <p className="mt-1 text-sm opacity-80">Saldo BTopup</p>
            <p className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">
              {formatIDR(Number(balance?.amount ?? 0))}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button asChild variant="secondary" size="lg" className="gap-1">
              <Link href="/topup/saldo">
                <Wallet className="h-4 w-4" />
                Top up saldo
              </Link>
            </Button>
            <Button
              asChild
              variant="ghost"
              size="lg"
              className="gap-1 bg-white/10 hover:bg-white/20 text-primary-foreground"
            >
              <Link href="/transactions">
                Riwayat
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {/* CATEGORY GRID - the main "menu" - 4 cols x 2 rows on desktop */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold tracking-tight">
            Pilih layanan
          </h2>
          <p className="text-xs text-muted-foreground">
            Tap untuk mulai topup
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {CATEGORIES.map((c) => (
            <Link
              key={c.href}
              href={c.href}
              className="card-premium group relative overflow-hidden p-5 transition-all hover:-translate-y-0.5 hover:border-primary/40"
            >
              <div
                className={`absolute inset-0 -z-0 bg-gradient-to-br ${c.accent} opacity-0 transition-opacity group-hover:opacity-100`}
              />
              <div className="relative">
                <div
                  className={`mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${c.accent}`}
                >
                  <c.icon className="h-5 w-5" />
                </div>
                <p className="text-sm font-semibold leading-tight">
                  {c.label}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {c.desc}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* RECENT TRANSACTIONS - compact, secondary */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold tracking-tight">
            Transaksi terbaru
          </h2>
          <Button asChild variant="ghost" size="sm" className="gap-1">
            <Link href="/transactions">
              Lihat semua
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>

        <Card>
          <CardContent className="p-0">
            {recent.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
                <Receipt className="mb-3 h-8 w-8 text-muted-foreground" />
                <p className="text-sm font-medium">Belum ada transaksi</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Mulai topup pertamamu sekarang.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-border/60">
                {recent.map((t) => (
                  <li key={t.id}>
                    <Link
                      href={`/transactions/${t.invoiceNumber}`}
                      className="flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-secondary/40"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {t.productName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {t.destination} · {formatDate(t.createdAt)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="hidden text-sm font-medium sm:inline">
                          {formatIDR(Number(t.amount))}
                        </span>
                        {statusBadge(t.status)}
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
