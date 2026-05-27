import { NextResponse } from "next/server";
import { auth } from "@/lib/session";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/topup/check-status?invoice=INV-20260526-XXXXXXXX
 *
 * Returns the latest known status of a transaction. Used by the client to
 * poll while a webhook hasn't arrived yet.
 */
export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
      { ok: false, message: "Tidak terautentikasi" },
      { status: 401 },
    );
  }

  const { searchParams } = new URL(req.url);
  const invoice = searchParams.get("invoice");
  if (!invoice) {
    return NextResponse.json(
      { ok: false, message: "invoice wajib diisi" },
      { status: 422 },
    );
  }

  const trx = await prisma.transaction.findUnique({
    where: { invoiceNumber: invoice },
    select: {
      invoiceNumber: true,
      userId: true,
      status: true,
      statusMessage: true,
      digiflazzSn: true,
      paidAt: true,
      completedAt: true,
      failedAt: true,
      duitkuPaymentUrl: true,
      amount: true,
      productName: true,
      destination: true,
    },
  });
  if (!trx || trx.userId !== session.user.id) {
    return NextResponse.json(
      { ok: false, message: "Transaksi tidak ditemukan" },
      { status: 404 },
    );
  }

  return NextResponse.json({
    ok: true,
    data: {
      invoiceNumber: trx.invoiceNumber,
      status: trx.status,
      statusMessage: trx.statusMessage,
      sn: trx.digiflazzSn,
      paidAt: trx.paidAt,
      completedAt: trx.completedAt,
      failedAt: trx.failedAt,
      paymentUrl: trx.duitkuPaymentUrl,
      amount: Number(trx.amount),
      productName: trx.productName,
      destination: trx.destination,
    },
  });
}
