import type { Metadata } from "next";
import Link from "next/link";
import { auth } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { formatDate, formatIDR } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Receipt } from "lucide-react";

export const metadata: Metadata = {
  title: "Riwayat Transaksi",
};

const STATUS_LABEL: Record<string, { label: string; variant: "default" | "success" | "destructive" | "warning" | "secondary" }> = {
  PENDING: { label: "Menunggu Bayar", variant: "secondary" },
  PAID: { label: "Sudah Dibayar", variant: "default" },
  PROCESSING: { label: "Diproses", variant: "default" },
  SUCCESS: { label: "Berhasil", variant: "success" },
  FAILED: { label: "Gagal", variant: "destructive" },
  REFUNDED: { label: "Refund", variant: "warning" },
  EXPIRED: { label: "Kedaluwarsa", variant: "destructive" },
  CANCELLED: { label: "Dibatalkan", variant: "destructive" },
};

export default async function TransactionsPage() {
  const session = await auth();
  const userId = session!.user.id;

  const transactions = await prisma.transaction.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      invoiceNumber: true,
      productName: true,
      destination: true,
      amount: true,
      status: true,
      createdAt: true,
      paymentMethod: true,
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Riwayat Transaksi
        </h1>
        <p className="text-sm text-muted-foreground">
          100 transaksi terbaru di akunmu.
        </p>
      </div>

      <Card>
        <CardContent className="p-0">
          {transactions.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
              <Receipt className="mb-3 h-8 w-8 text-muted-foreground" />
              <p className="text-sm font-medium">Belum ada transaksi</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Transaksimu akan muncul di sini.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-border/60">
              {transactions.map((t) => {
                const meta = STATUS_LABEL[t.status] ?? STATUS_LABEL.PENDING!;
                return (
                  <li key={t.id}>
                    <Link
                      href={`/transactions/${t.invoiceNumber}`}
                      className="flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-secondary/40"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-sm font-medium">
                            {t.productName}
                          </p>
                          <Badge variant={meta.variant} className="shrink-0">
                            {meta.label}
                          </Badge>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {t.invoiceNumber} · {t.destination} ·{" "}
                          {formatDate(t.createdAt)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold">
                          {formatIDR(Number(t.amount))}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {t.paymentMethod === "BALANCE"
                            ? "Saldo"
                            : "Duitku"}
                        </p>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
