import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { auth } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { TransactionDetail } from "@/components/topup/transaction-detail";

interface PageProps {
  params: { invoice: string };
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  return { title: `Transaksi ${params.invoice}` };
}

export default async function TransactionDetailPage({ params }: PageProps) {
  const session = await auth();
  const userId = session!.user.id;

  const trx = await prisma.transaction.findUnique({
    where: { invoiceNumber: params.invoice },
    select: {
      id: true,
      invoiceNumber: true,
      userId: true,
      productName: true,
      productSku: true,
      destination: true,
      amount: true,
      status: true,
      statusMessage: true,
      paymentMethod: true,
      duitkuPaymentUrl: true,
      duitkuPaymentMethod: true,
      digiflazzSn: true,
      paidAt: true,
      processedAt: true,
      completedAt: true,
      failedAt: true,
      expiredAt: true,
      createdAt: true,
    },
  });

  if (!trx || trx.userId !== userId) notFound();

  return (
    <div className="space-y-4">
      <div>
        <Button asChild variant="ghost" size="sm" className="mb-2 gap-1">
          <Link href="/transactions">
            <ChevronLeft className="h-4 w-4" />
            Kembali ke riwayat
          </Link>
        </Button>
        <h1 className="text-2xl font-semibold tracking-tight">
          Detail Transaksi
        </h1>
        <p className="text-sm text-muted-foreground">
          {trx.invoiceNumber}
        </p>
      </div>

      <TransactionDetail
        initial={{
          invoiceNumber: trx.invoiceNumber,
          productName: trx.productName,
          productSku: trx.productSku,
          destination: trx.destination,
          amount: Number(trx.amount),
          status: trx.status,
          statusMessage: trx.statusMessage,
          paymentMethod: trx.paymentMethod,
          duitkuPaymentUrl: trx.duitkuPaymentUrl,
          duitkuPaymentMethod: trx.duitkuPaymentMethod,
          sn: trx.digiflazzSn,
          createdAt: trx.createdAt.toISOString(),
          paidAt: trx.paidAt?.toISOString() ?? null,
          processedAt: trx.processedAt?.toISOString() ?? null,
          completedAt: trx.completedAt?.toISOString() ?? null,
          failedAt: trx.failedAt?.toISOString() ?? null,
          expiredAt: trx.expiredAt?.toISOString() ?? null,
        }}
      />
    </div>
  );
}
