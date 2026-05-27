import type { Metadata } from "next";
import {
  CircleDollarSign,
  Package,
  Receipt,
  Users,
  TrendingUp,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatIDR, formatDate } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = { title: "Admin · Ringkasan" };

export default async function AdminDashboardPage() {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const [
    totalUsers,
    totalProducts,
    totalTransactions,
    revenueAggregate,
    todayRevenueAggregate,
    pendingCount,
    recent,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.product.count(),
    prisma.transaction.count(),
    prisma.transaction.aggregate({
      _sum: { amount: true },
      where: { status: "SUCCESS" },
    }),
    prisma.transaction.aggregate({
      _sum: { amount: true },
      where: { status: "SUCCESS", completedAt: { gte: startOfDay } },
    }),
    prisma.transaction.count({
      where: { status: { in: ["PENDING", "PAID", "PROCESSING"] } },
    }),
    prisma.transaction.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      select: {
        id: true,
        invoiceNumber: true,
        productName: true,
        destination: true,
        amount: true,
        status: true,
        createdAt: true,
        user: { select: { name: true, email: true } },
      },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Ringkasan</h1>
        <p className="text-sm text-muted-foreground">
          Status realtime dari operasional BTopup.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={CircleDollarSign}
          label="Pendapatan total"
          value={formatIDR(Number(revenueAggregate._sum.amount ?? 0))}
        />
        <StatCard
          icon={TrendingUp}
          label="Pendapatan hari ini"
          value={formatIDR(Number(todayRevenueAggregate._sum.amount ?? 0))}
        />
        <StatCard
          icon={Receipt}
          label="Transaksi"
          value={totalTransactions.toString()}
          hint={`${pendingCount} sedang diproses`}
        />
        <StatCard icon={Users} label="Pengguna" value={totalUsers.toString()} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardContent className="p-0">
            <div className="flex items-center justify-between border-b border-border/60 px-5 py-4">
              <p className="text-sm font-semibold">Transaksi terbaru</p>
              <Package className="h-4 w-4 text-muted-foreground" />
            </div>
            <ul className="divide-y divide-border/60">
              {recent.map((t) => (
                <li
                  key={t.id}
                  className="flex items-center justify-between gap-4 px-5 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {t.productName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {t.user?.name} · {t.destination} ·{" "}
                      {formatDate(t.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="hidden text-sm font-medium sm:inline">
                      {formatIDR(Number(t.amount))}
                    </span>
                    <StatusPill status={t.status} />
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-sm font-semibold">Katalog Produk</p>
            <p className="mt-2 text-3xl font-semibold">{totalProducts}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Sinkronkan dari Digiflazz untuk memperbarui daftar.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">
            {label}
          </p>
          <Icon className="h-4 w-4 text-muted-foreground" />
        </div>
        <p className="text-2xl font-semibold">{value}</p>
        {hint && (
          <p className="mt-2 text-xs text-muted-foreground">{hint}</p>
        )}
      </CardContent>
    </Card>
  );
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, { variant: "default" | "success" | "destructive" | "warning" | "secondary"; label: string }> = {
    PENDING: { variant: "secondary", label: "Pending" },
    PAID: { variant: "default", label: "Paid" },
    PROCESSING: { variant: "default", label: "Proses" },
    SUCCESS: { variant: "success", label: "Sukses" },
    FAILED: { variant: "destructive", label: "Gagal" },
    REFUNDED: { variant: "warning", label: "Refund" },
    EXPIRED: { variant: "destructive", label: "Expired" },
    CANCELLED: { variant: "destructive", label: "Cancel" },
  };
  const m = map[status] ?? map.PENDING!;
  return <Badge variant={m.variant}>{m.label}</Badge>;
}
