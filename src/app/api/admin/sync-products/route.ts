import { NextResponse } from "next/server";
import { Prisma, type ProductCategory } from "@prisma/client";
import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { digiflazzService } from "@/services/digiflazz.service";
import type { DigiflazzPriceListItem } from "@/types/digiflazz";

/**
 * POST /api/admin/sync-products
 * Pulls master price list from Digiflazz, then upserts each item into our
 * Product table. Default markup: +5% on basePrice.
 *
 * Existing products that are no longer in Digiflazz are NOT deleted (we keep
 * them so historical transactions remain intact); they are marked INACTIVE.
 */
const DEFAULT_MARKUP = 1.05;

function mapCategory(input: string): ProductCategory {
  const c = input.toLowerCase();
  if (c.includes("pulsa")) return "PULSA";
  if (c.includes("data") || c.includes("paket")) return "PAKET_DATA";
  if (c.includes("game") || c.includes("voucher game")) return "GAME";
  if (c.includes("pln") || c.includes("listrik") || c.includes("token"))
    return "PLN";
  if (c.includes("emoney") || c.includes("e-money") || c.includes("uang elektronik"))
    return "EMONEY";
  if (c.includes("voucher")) return "VOUCHER";
  if (c.includes("stream")) return "STREAMING";
  return "OTHER";
}

export async function POST() {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json(
      { ok: false, message: "Akses ditolak" },
      { status: 403 },
    );
  }

  let items: DigiflazzPriceListItem[] = [];
  try {
    items = await digiflazzService.getPriceList();
  } catch (e) {
    return NextResponse.json(
      {
        ok: false,
        message: e instanceof Error ? e.message : "Gagal mengambil price list",
      },
      { status: 502 },
    );
  }

  if (!items.length) {
    return NextResponse.json({
      ok: true,
      upserted: 0,
      message: "Tidak ada item dari Digiflazz",
    });
  }

  // Process in chunks to avoid huge transactions
  const remoteSkus = new Set(items.map((i) => i.buyer_sku_code));
  let upserted = 0;

  const CHUNK = 50;
  for (let i = 0; i < items.length; i += CHUNK) {
    const slice = items.slice(i, i + CHUNK);
    await prisma.$transaction(
      slice.map((item) => {
        const basePrice = new Prisma.Decimal(item.price);
        const sellPrice = basePrice.mul(DEFAULT_MARKUP).toFixed(0);
        const productStatus =
          item.buyer_product_status && item.seller_product_status
            ? "ACTIVE"
            : "INACTIVE";

        return prisma.product.upsert({
          where: { sku: item.buyer_sku_code },
          update: {
            name: item.product_name,
            category: mapCategory(item.category),
            brand: item.brand,
            type: item.type,
            basePrice,
            sellPrice: new Prisma.Decimal(sellPrice),
            description: item.desc,
            status: productStatus,
            sellerName: item.seller_name,
            buyerSkuCode: item.buyer_sku_code,
            buyerProductStatus: item.buyer_product_status,
            sellerProductStatus: item.seller_product_status,
            unlimitedStock: item.unlimited_stock,
            stock: item.unlimited_stock ? null : item.stock,
            multi: item.multi,
            startCutOff: item.start_cut_off,
            endCutOff: item.end_cut_off,
          },
          create: {
            sku: item.buyer_sku_code,
            name: item.product_name,
            category: mapCategory(item.category),
            brand: item.brand,
            type: item.type,
            basePrice,
            sellPrice: new Prisma.Decimal(sellPrice),
            description: item.desc,
            status: productStatus,
            sellerName: item.seller_name,
            buyerSkuCode: item.buyer_sku_code,
            buyerProductStatus: item.buyer_product_status,
            sellerProductStatus: item.seller_product_status,
            unlimitedStock: item.unlimited_stock,
            stock: item.unlimited_stock ? null : item.stock,
            multi: item.multi,
            startCutOff: item.start_cut_off,
            endCutOff: item.end_cut_off,
          },
        });
      }),
    );
    upserted += slice.length;
  }

  // Mark stale products as INACTIVE (keep history intact)
  await prisma.product.updateMany({
    where: { sku: { notIn: Array.from(remoteSkus) }, status: "ACTIVE" },
    data: { status: "INACTIVE" },
  });

  return NextResponse.json({ ok: true, upserted });
}
