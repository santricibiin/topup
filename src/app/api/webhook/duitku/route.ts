import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { duitkuService } from "@/services/duitku.service";
import { digiflazzService } from "@/services/digiflazz.service";
import { emitTransactionUpdate, emitBalanceUpdate } from "@/lib/socket";
import type { DuitkuWebhookPayload } from "@/types/duitku";

/**
 * Duitku Webhook Handler (Callback)
 * Endpoint: POST /api/webhook/duitku
 *
 * Flow:
 *  1. Read raw request (form-encoded or JSON depending on Duitku settings)
 *  2. Verify MD5 signature: MD5(merchantCode + amount + merchantOrderId + apiKey)
 *  3. If valid + resultCode = "00":
 *      - Mark transaction PAID
 *      - Forward order to Digiflazz (best-effort)
 *  4. Always return HTTP 200 to prevent retries (Duitku considers any non-200
 *     a failure and will retry).
 */
export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for") ?? req.headers.get("x-real-ip");
  const contentType = req.headers.get("content-type") ?? "";

  let payload: DuitkuWebhookPayload;
  try {
    if (contentType.includes("application/json")) {
      payload = (await req.json()) as DuitkuWebhookPayload;
    } else {
      const form = await req.formData();
      payload = Object.fromEntries(form.entries()) as unknown as DuitkuWebhookPayload;
    }
  } catch {
    return NextResponse.json({ ok: false, message: "Invalid body" }, { status: 400 });
  }

  // 1. Signature verification (mandatory)
  const validSignature = duitkuService.verifyCallbackSignature(payload);

  await prisma.paymentGatewayLog.create({
    data: {
      provider: "DUITKU",
      direction: "WEBHOOK",
      endpoint: "/api/webhook/duitku",
      requestBody: JSON.stringify(payload),
      signatureValid: validSignature,
      remoteIp: ip ?? undefined,
    },
  });

  if (!validSignature) {
    return NextResponse.json(
      { ok: false, message: "Invalid signature" },
      { status: 401 },
    );
  }

  // 2. Find transaction by merchantOrderId (we use invoiceNumber)
  const trx = await prisma.transaction.findUnique({
    where: { invoiceNumber: payload.merchantOrderId },
    select: {
      id: true,
      invoiceNumber: true,
      userId: true,
      productSku: true,
      destination: true,
      amount: true,
      status: true,
      productName: true,
    },
  });

  if (!trx) {
    return NextResponse.json({ ok: true, message: "Unknown transaction" });
  }

  // Idempotency: ignore if already moved past PENDING (except expired -> reactivate is NOT allowed)
  if (trx.status !== "PENDING") {
    return NextResponse.json({ ok: true, message: "Already processed" });
  }

  // Verify amount matches
  if (Number(payload.amount) !== Number(trx.amount)) {
    await prisma.transaction.update({
      where: { id: trx.id },
      data: {
        status: "FAILED",
        statusMessage: "Mismatch amount in webhook",
        failedAt: new Date(),
      },
    });
    return NextResponse.json({ ok: true });
  }

  // 3. Branch on resultCode
  if (payload.resultCode === "00") {
    // Payment successful -> mark PAID, then forward to Digiflazz
    await prisma.transaction.update({
      where: { id: trx.id },
      data: {
        status: "PAID",
        paidAt: new Date(),
        statusMessage: "Pembayaran berhasil",
      },
    });
    emitTransactionUpdate(trx.userId, {
      invoiceNumber: trx.invoiceNumber,
      status: "PAID",
      statusMessage: "Pembayaran berhasil",
      paidAt: new Date().toISOString(),
    });

    try {
      const digi = await digiflazzService.createOrder({
        buyerSkuCode: trx.productSku,
        customerNo: trx.destination,
        refId: trx.invoiceNumber,
        transactionId: trx.id,
      });

      const status =
        digi.status === "Sukses"
          ? "SUCCESS"
          : digi.status === "Gagal"
            ? "FAILED"
            : "PROCESSING";

      await prisma.transaction.update({
        where: { id: trx.id },
        data: {
          status,
          digiflazzRefId: trx.invoiceNumber,
          digiflazzTrxId: digi.trx_id,
          digiflazzSn: digi.sn,
          digiflazzMessage: digi.message,
          statusMessage: digi.message,
          processedAt: new Date(),
          completedAt: status === "SUCCESS" ? new Date() : null,
          failedAt: status === "FAILED" ? new Date() : null,
        },
      });

      emitTransactionUpdate(trx.userId, {
        invoiceNumber: trx.invoiceNumber,
        status,
        statusMessage: digi.message,
        sn: digi.sn ?? null,
        completedAt: status === "SUCCESS" ? new Date().toISOString() : null,
        failedAt: status === "FAILED" ? new Date().toISOString() : null,
      });

      // If Digiflazz failed, the user paid via Duitku but didn't receive product.
      // Issue a balance credit (refund) so they can retry.
      if (status === "FAILED") {
        await prisma.$transaction(async (tx) => {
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

          emitBalanceUpdate(trx.userId, Number(newAmount));
        });
        emitTransactionUpdate(trx.userId, {
          invoiceNumber: trx.invoiceNumber,
          status: "REFUNDED",
          statusMessage: "Refund: gagal di provider",
        });
      }
    } catch (e) {
      console.error("[WEBHOOK_DUITKU->DIGIFLAZZ]", e);
      await prisma.transaction.update({
        where: { id: trx.id },
        data: {
          status: "PROCESSING",
          statusMessage: "Menunggu konfirmasi provider",
        },
      });
    }

    return NextResponse.json({ ok: true });
  }

  // resultCode != "00" -> payment failed/cancelled
  await prisma.transaction.update({
    where: { id: trx.id },
    data: {
      status: "FAILED",
      statusMessage: "Pembayaran gagal",
      failedAt: new Date(),
    },
  });
  emitTransactionUpdate(trx.userId, {
    invoiceNumber: trx.invoiceNumber,
    status: "FAILED",
    statusMessage: "Pembayaran gagal",
    failedAt: new Date().toISOString(),
  });
  return NextResponse.json({ ok: true });
}
