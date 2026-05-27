import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import {
  adjustBalanceSchema,
  updateUserStatusSchema,
} from "@/schemas/admin.schema";
import { emitBalanceUpdate } from "@/lib/socket";

/**
 * PATCH /api/admin/users
 *  - mode = "status"   -> body: { userId, status }
 *  - mode = "balance"  -> body: { userId, amount, description }
 *
 * Mengubah status user atau melakukan ADJUSTMENT saldo (positive/negative).
 * Saldo perubahan masuk ke ledger BalanceMutation supaya audit trail jelas.
 */
export async function PATCH(req: Request) {
  let admin: { id: string; name: string } | undefined;
  try {
    const u = await requireAdmin();
    admin = { id: u.id, name: u.name };
  } catch {
    return NextResponse.json(
      { ok: false, message: "Akses ditolak" },
      { status: 403 },
    );
  }

  const url = new URL(req.url);
  const mode = url.searchParams.get("mode");

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, message: "Body tidak valid" },
      { status: 400 },
    );
  }

  if (mode === "status") {
    const parsed = updateUserStatusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          message: parsed.error.issues[0]?.message ?? "Input tidak valid",
        },
        { status: 422 },
      );
    }
    const { userId, status } = parsed.data;
    if (userId === admin?.id) {
      return NextResponse.json(
        { ok: false, message: "Tidak bisa mengubah status akun sendiri" },
        { status: 400 },
      );
    }
    await prisma.user.update({ where: { id: userId }, data: { status } });
    return NextResponse.json({ ok: true });
  }

  if (mode === "balance") {
    const parsed = adjustBalanceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          message: parsed.error.issues[0]?.message ?? "Input tidak valid",
        },
        { status: 422 },
      );
    }
    const { userId, amount, description } = parsed.data;

    const result = await prisma.$transaction(async (tx) => {
      const bal = await tx.balance.findUnique({
        where: { userId },
        select: { id: true, amount: true, version: true },
      });
      if (!bal) throw new Error("Saldo user tidak ditemukan");

      const delta = new Prisma.Decimal(amount);
      const newAmount = new Prisma.Decimal(bal.amount).plus(delta);
      if (newAmount.isNegative()) {
        throw new Error("Saldo tidak boleh negatif");
      }

      const updated = await tx.balance.updateMany({
        where: { id: bal.id, version: bal.version },
        data: { amount: newAmount, version: { increment: 1 } },
      });
      if (updated.count === 0) throw new Error("Saldo sedang dimutasi, coba lagi");

      await tx.balanceMutation.create({
        data: {
          userId,
          type: "ADJUSTMENT",
          amount: delta,
          balanceBefore: bal.amount,
          balanceAfter: newAmount,
          description: `[ADMIN ${admin?.name ?? "system"}] ${description}`,
        },
      });

      return { newAmount: Number(newAmount) };
    });

    emitBalanceUpdate(userId, result.newAmount);
    return NextResponse.json({ ok: true, balance: result.newAmount });
  }

  return NextResponse.json(
    { ok: false, message: "Mode tidak valid (pakai ?mode=status|balance)" },
    { status: 400 },
  );
}
