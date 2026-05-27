import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { auth } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { topupOrderSchema } from "@/schemas/topup.schema";
import { generateInvoiceNumber } from "@/lib/utils";
import { digiflazzService } from "@/services/digiflazz.service";
import { duitkuService } from "@/services/duitku.service";
import { PAYMENT_EXPIRY_MINUTES } from "@/constants";
import { emitTransactionUpdate, emitBalanceUpdate } from "@/lib/socket";

/**
 * POST /api/topup/order
 *
 * Creates a topup transaction.
 *
 * - paymentMethod = BALANCE
 *     Atomically:
 *       1) Lock + verify user balance
 *       2) Deduct balance, write BalanceMutation, create Transaction (PROCESSING)
 *       3) Hit Digiflazz. On failure -> rollback (refund) within try/catch.
 *
 * - paymentMethod = DUITKU
 *     1) Create PENDING transaction (no balance change yet)
 *     2) Hit Duitku to create invoice
 *     3) Save Duitku reference + payment URL on transaction
 *     4) Return paymentUrl to client
 */
export async function POST(req: Request) {
  // 1. Auth
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
      { ok: false, message: "Tidak terautentikasi" },
      { status: 401 },
    );
  }
  if (session.user.status !== "ACTIVE") {
    return NextResponse.json(
      { ok: false, message: "Akun tidak aktif" },
      { status: 403 },
    );
  }

  // 2. Validate body
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, message: "Body tidak valid" },
      { status: 400 },
    );
  }
  const parsed = topupOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Input tidak valid",
      },
      { status: 422 },
    );
  }
  const input = parsed.data;

  // 3. Load product + ensure ACTIVE
  const product = await prisma.product.findUnique({
    where: { id: input.productId },
    select: {
      id: true,
      sku: true,
      name: true,
      sellPrice: true,
      basePrice: true,
      status: true,
    },
  });
  if (!product || product.status !== "ACTIVE") {
    return NextResponse.json(
      { ok: false, message: "Produk tidak tersedia" },
      { status: 404 },
    );
  }

  const invoiceNumber = generateInvoiceNumber("INV");
  const amount = new Prisma.Decimal(product.sellPrice);

  try {
    // === BRANCH A: Pay with internal balance ===
    if (input.paymentMethod === "BALANCE") {
      const transaction = await prisma.$transaction(async (tx) => {
        // Re-read balance with row-level lock semantics by relying on
        // unique-constraint update; if version mismatch -> retry pattern (omitted).
        const bal = await tx.balance.findUnique({
          where: { userId: session.user.id },
          select: { id: true, amount: true, version: true },
        });
        if (!bal) throw new Error("Saldo tidak ditemukan");
        if (Number(bal.amount) < Number(amount)) {
          throw new Error("Saldo tidak mencukupi");
        }

        const newAmount = new Prisma.Decimal(bal.amount).minus(amount);

        // Optimistic lock - throws if another request already updated
        const updated = await tx.balance.updateMany({
          where: { id: bal.id, version: bal.version },
          data: { amount: newAmount, version: { increment: 1 } },
        });
        if (updated.count === 0) {
          throw new Error("Saldo sedang diperbarui, coba lagi.");
        }

        const trx = await tx.transaction.create({
          data: {
            invoiceNumber,
            userId: session.user.id,
            productId: product.id,
            productSku: product.sku,
            productName: product.name,
            productPrice: amount,
            productCost: product.basePrice,
            destination: input.destination,
            paymentMethod: "BALANCE",
            amount,
            status: "PROCESSING",
            paidAt: new Date(),
          },
        });

        await tx.balanceMutation.create({
          data: {
            userId: session.user.id,
            type: "PURCHASE",
            amount: amount.negated(),
            balanceBefore: bal.amount,
            balanceAfter: newAmount,
            description: `Pembelian ${product.name}`,
            transactionId: trx.id,
            referenceId: trx.invoiceNumber,
          },
        });

        return trx;
      });

      // Hit Digiflazz outside the DB tx (network must NOT block locks).
      try {
        const digiResp = await digiflazzService.createOrder({
          buyerSkuCode: product.sku,
          customerNo: input.destination,
          refId: transaction.invoiceNumber,
          transactionId: transaction.id,
        });

        // Update transaction with Digiflazz status
        const digiStatus =
          digiResp.status === "Sukses"
            ? "SUCCESS"
            : digiResp.status === "Gagal"
              ? "FAILED"
              : "PROCESSING";

        await prisma.transaction.update({
          where: { id: transaction.id },
          data: {
            status: digiStatus,
            digiflazzRefId: transaction.invoiceNumber,
            digiflazzTrxId: digiResp.trx_id,
            digiflazzSn: digiResp.sn,
            digiflazzMessage: digiResp.message,
            statusMessage: digiResp.message,
            processedAt: new Date(),
            completedAt: digiStatus === "SUCCESS" ? new Date() : null,
            failedAt: digiStatus === "FAILED" ? new Date() : null,
          },
        });

        // Auto-refund on confirmed failure
        if (digiStatus === "FAILED") {
          await refundBalance(transaction.id, session.user.id, amount, product.name);
        }

        // Emit realtime status to subscribers
        emitTransactionUpdate(session.user.id, {
          invoiceNumber: transaction.invoiceNumber,
          status: digiStatus === "FAILED" ? "REFUNDED" : digiStatus,
          statusMessage: digiResp.message,
          sn: digiResp.sn ?? null,
          amount: Number(amount),
          productName: product.name,
          destination: input.destination,
          completedAt: digiStatus === "SUCCESS" ? new Date().toISOString() : null,
          failedAt: digiStatus === "FAILED" ? new Date().toISOString() : null,
        });

        return NextResponse.json({
          ok: true,
          invoiceNumber: transaction.invoiceNumber,
          status: digiStatus,
        });
      } catch (e) {
        // Network/timeout to Digiflazz: keep PROCESSING; status will be reconciled
        // by webhook or polling. We DO NOT refund here because Digiflazz may
        // have actually accepted the order (idempotent ref_id allows resubmit).
        console.error("[DIGIFLAZZ_ORDER]", e);
        await prisma.transaction.update({
          where: { id: transaction.id },
          data: {
            status: "PROCESSING",
            statusMessage:
              "Menunggu konfirmasi dari provider. Status akan diperbarui otomatis.",
          },
        });
        return NextResponse.json({
          ok: true,
          invoiceNumber: transaction.invoiceNumber,
          status: "PROCESSING",
        });
      }
    }

    // === BRANCH B: Pay with Duitku ===
    const expiry = new Date(Date.now() + PAYMENT_EXPIRY_MINUTES * 60_000);

    const transaction = await prisma.transaction.create({
      data: {
        invoiceNumber,
        userId: session.user.id,
        productId: product.id,
        productSku: product.sku,
        productName: product.name,
        productPrice: amount,
        productCost: product.basePrice,
        destination: input.destination,
        paymentMethod: "DUITKU",
        amount,
        status: "PENDING",
        duitkuPaymentMethod: input.duitkuChannel,
        expiredAt: expiry,
      },
    });

    try {
      const inv = await duitkuService.createInvoice({
        transactionId: transaction.id,
        merchantOrderId: transaction.invoiceNumber,
        amount: Number(amount),
        productDetails: product.name,
        customerName: session.user.name,
        customerEmail: session.user.email,
        paymentMethod: input.duitkuChannel,
        expiryMinutes: PAYMENT_EXPIRY_MINUTES,
      });

      await prisma.transaction.update({
        where: { id: transaction.id },
        data: {
          duitkuReference: inv.reference,
          duitkuPaymentUrl: inv.paymentUrl,
          statusMessage: inv.statusMessage,
        },
      });

      return NextResponse.json({
        ok: true,
        invoiceNumber: transaction.invoiceNumber,
        paymentUrl: inv.paymentUrl,
      });
    } catch (e) {
      console.error("[DUITKU_INVOICE]", e);
      await prisma.transaction.update({
        where: { id: transaction.id },
        data: { status: "CANCELLED", statusMessage: "Gagal membuat invoice" },
      });
      return NextResponse.json(
        {
          ok: false,
          message: "Gagal terhubung ke payment gateway. Coba lagi.",
        },
        { status: 502 },
      );
    }
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Gagal membuat transaksi";
    return NextResponse.json({ ok: false, message: msg }, { status: 400 });
  }
}

/**
 * Helper: refund the user's balance and mark the transaction as REFUNDED.
 */
async function refundBalance(
  transactionId: string,
  userId: string,
  amount: Prisma.Decimal,
  productName: string,
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const bal = await tx.balance.findUnique({
      where: { userId },
      select: { id: true, amount: true, version: true },
    });
    if (!bal) throw new Error("Saldo hilang saat refund");

    const newAmount = new Prisma.Decimal(bal.amount).plus(amount);
    await tx.balance.updateMany({
      where: { id: bal.id, version: bal.version },
      data: { amount: newAmount, version: { increment: 1 } },
    });

    await tx.balanceMutation.create({
      data: {
        userId,
        type: "REFUND",
        amount,
        balanceBefore: bal.amount,
        balanceAfter: newAmount,
        description: `Refund: ${productName}`,
        transactionId,
      },
    });

    await tx.transaction.update({
      where: { id: transactionId },
      data: { status: "REFUNDED", failedAt: new Date() },
    });

    // Notify client about updated balance
    emitBalanceUpdate(userId, Number(newAmount));
  });
}
