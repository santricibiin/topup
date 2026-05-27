import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { formatDate, formatIDR } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = { title: "Admin · Transaksi" };

export default async function AdminTransactionsPage() {
  const transactions = await prisma.transaction.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    select: {
      id: true,
      invoiceNumber: true,
      productName: true,
      destination: true,
      amount: true,
      status: true,
      paymentMethod: true,
      createdAt: true,
      user: { select: { name: true, email: true } },
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Transaksi</h1>
        <p className="text-sm text-muted-foreground">
          200 transaksi terbaru di seluruh sistem.
        </p>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto no-scrollbar">
            <table className="w-full text-sm">
              <thead className="border-b border-border/60 bg-secondary/40">
                <tr className="text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Invoice</th>
                  <th className="px-4 py-3 font-medium">User</th>
                  <th className="px-4 py-3 font-medium">Produk</th>
                  <th className="px-4 py-3 font-medium">Tujuan</th>
                  <th className="px-4 py-3 text-right font-medium">Total</th>
                  <th className="px-4 py-3 font-medium">Bayar</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Tanggal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {transactions.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-12 text-center text-muted-foreground">
                      Belum ada transaksi.
                    </td>
                  </tr>
                ) : (
                  transactions.map((t) => (
                    <tr key={t.id}>
                      <td className="px-4 py-3 font-mono text-xs">
                        {t.invoiceNumber}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col">
                          <span>{t.user?.name}</span>
                          <span className="text-xs text-muted-foreground">
                            {t.user?.email}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">{t.productName}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {t.destination}
                      </td>
                      <td className="px-4 py-3 text-right font-medium">
                        {formatIDR(Number(t.amount))}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {t.paymentMethod}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={statusVariant(t.status)}>
                          {t.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {formatDate(t.createdAt)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function statusVariant(status: string) {
  switch (status) {
    case "SUCCESS":
      return "success";
    case "FAILED":
    case "EXPIRED":
    case "CANCELLED":
      return "destructive";
    case "REFUNDED":
      return "warning";
    case "PAID":
    case "PROCESSING":
      return "default";
    default:
      return "secondary";
  }
}
