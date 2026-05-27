import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { digiflazzService } from "@/services/digiflazz.service";
import { emitTransactionUpdate, emitBalanceUpdate } from "@/lib/socket";
import type { DigiflazzWebhookPayload } from "@/types/digiflazz";

/**
 * Digiflazz Webhook Handler.
 * Endpoint: POST /api/webhook/digiflazz
 *
 * Verifies x-hub-signature header (sha1=HMAC) before trusting payload.
 *
 * - On status "Sukses"    -> SUCCESS
 * - On status "Gagal"     -> FAILED + auto-refund balance
 * - On status "Pending"   -> PROCESSING
 *
 * Always returns 200 to acknowledge receipt.
 */
export async function POST(req: Request) {
  const raw = await req.text();
  const signature = req.headers.get("x-hub-signature");
  const ip = req.headers.get("x-forwarded-for") ?? req.headers.get("x-real-ip");

  const valid = digiflazzService.verifyWebhookSignature(raw, signature);

  let payload: DigiflazzWebhookPayload | null = null;
  try {
    payload = JSON.parse(raw) as DigiflazzWebhookPayload;
  } catch {
    /* noop */
  }

  await prisma.paymentGatewayLog.create({
    data: {
      provider: "DIGIFLAZZ",
      direction: "WEBHOOK",
      endpoint: "/api/webhook/digiflazz",
      requestBody: raw,
      signatureValid: valid,
      remoteIp: ip ?? undefined,
    },
  });

  if (!valid || !payload) {
    return NextResponse.json(
      { ok: false, message: "Invalid signature" },
      { status: 401 },
    );
  }

  const data = payload.data;
  const trx = await prisma.transaction.findUnique({
    where: { invoiceNumber: data.ref_id },
    select: {
      id: true,
      userId: true,
      amount: true,
      status: true,
      productName: true,
      paymentMethod: true,
    },
  });
  if (!trx) {
    return NextResponse.json({ ok: true, message: "Unknown transaction" });
  }

  // Idempotency
  if (trx.status === "SUCCESS" || trx.status === "REFUNDED") {
    return NextResponse.json({ ok: true, message: "Already finalized" });
  }

  if (data.status === "Sukses") {
    await prisma.transaction.update({
      where: { id: trx.id },
      data: {
        status: "SUCCESS",
        digiflazzSn: data.sn,
        digiflazzTrxId: data.trx_id,
        digiflazzMessage: data.message,
        statusMessage: data.message,
        completedAt: new Date(),
        processedAt: new Date(),
      },
    });
    emitTransactionUpdate(trx.userId, {
      invoiceNumber: data.ref_id,
      status: "SUCCESS",
      statusMessage: data.message,
      sn: data.sn ?? null,
      completedAt: new Date().toISOString(),
    });
    return NextResponse.json({ ok: true });
  }

  if (data.status === "Gagal") {
    await prisma.$transaction(async (tx) => {
      await tx.transaction.update({
        where: { id: trx.id },
        data: {
          status: "FAILED",
          digiflazzMessage: data.message,
          statusMessage: data.message,
          failedAt: new Date(),
        },
      });

      // Refund user balance for both BALANCE and DUITKU payments
      const bal = await tx.balance.findUnique({
        where: { userId: trx.userId },
        select: { id: true, amount: true, version: true },
      });
      if (!bal) return;

      const credit = new Prisma.Decimal(trx.amount);
      const newAmount = new Prisma.Decimal(bal.amount).plus(credit);
      await tx.balance.updateMany({
        where: { id: bal.id, version: bal.version },
        data: { amount: newAmount, version: { increment: 1 } },
      });
      await tx.balanceMutation.create({
        data: {
          userId: trx.userId,
          type: "REFUND",
          amount: credit,
          balanceBefore: bal.amount,
          balanceAfter: newAmount,
          description: `Refund (gagal di provider): ${trx.productName}`,
          transactionId: trx.id,
        },
      });
      await tx.transaction.update({
        where: { id: trx.id },
        data: { status: "REFUNDED" },
      });

      // Realtime: balance + transaction
      emitBalanceUpdate(trx.userId, Number(newAmount));
    });
    emitTransactionUpdate(trx.userId, {
      invoiceNumber: data.ref_id,
      status: "REFUNDED",
      statusMessage: data.message,
      failedAt: new Date().toISOString(),
    });
    return NextResponse.json({ ok: true });
  }

  // Pending
  await prisma.transaction.update({
    where: { id: trx.id },
    data: {
      status: "PROCESSING",
      digiflazzMessage: data.message,
      statusMessage: data.message,
    },
  });
  emitTransactionUpdate(trx.userId, {
    invoiceNumber: data.ref_id,
    status: "PROCESSING",
    statusMessage: data.message,
  });
  return NextResponse.json({ ok: true });
}
