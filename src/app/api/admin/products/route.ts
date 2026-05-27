import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { updateProductSchema } from "@/schemas/admin.schema";

/**
 * PATCH /api/admin/products
 * Update sellPrice / status / sortOrder for a product.
 */
export async function PATCH(req: Request) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json(
      { ok: false, message: "Akses ditolak" },
      { status: 403 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, message: "Body tidak valid" },
      { status: 400 },
    );
  }

  const parsed = updateProductSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Input tidak valid",
      },
      { status: 422 },
    );
  }

  const { id, sellPrice, status, isFlashSale, sortOrder } = parsed.data;
  try {
    const updated = await prisma.product.update({
      where: { id },
      data: {
        sellPrice: new Prisma.Decimal(sellPrice),
        status,
        isFlashSale,
        sortOrder,
      },
      select: { id: true, sellPrice: true, status: true },
    });
    return NextResponse.json({
      ok: true,
      data: { ...updated, sellPrice: Number(updated.sellPrice) },
    });
  } catch {
    return NextResponse.json(
      { ok: false, message: "Produk tidak ditemukan" },
      { status: 404 },
    );
  }
}
