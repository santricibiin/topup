import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { formatIDR } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SyncProductsButton } from "@/components/admin/sync-products-button";

export const metadata: Metadata = { title: "Admin · Produk" };

export default async function AdminProductsPage() {
  const products = await prisma.product.findMany({
    orderBy: [{ category: "asc" }, { brand: "asc" }, { sellPrice: "asc" }],
    take: 200,
    select: {
      id: true,
      sku: true,
      name: true,
      category: true,
      brand: true,
      basePrice: true,
      sellPrice: true,
      status: true,
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Produk</h1>
          <p className="text-sm text-muted-foreground">
            Daftar produk yang tersedia. Sinkronkan dari Digiflazz bila perlu.
          </p>
        </div>
        <SyncProductsButton />
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto no-scrollbar">
            <table className="w-full text-sm">
              <thead className="border-b border-border/60 bg-secondary/40">
                <tr className="text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-3 font-medium">SKU</th>
                  <th className="px-4 py-3 font-medium">Nama</th>
                  <th className="px-4 py-3 font-medium">Kategori</th>
                  <th className="px-4 py-3 font-medium">Brand</th>
                  <th className="px-4 py-3 text-right font-medium">Harga Beli</th>
                  <th className="px-4 py-3 text-right font-medium">Harga Jual</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {products.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-muted-foreground">
                      Belum ada produk. Klik tombol "Sinkronkan dari Digiflazz".
                    </td>
                  </tr>
                ) : (
                  products.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3 font-mono text-xs">{p.sku}</td>
                      <td className="px-4 py-3">{p.name}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {p.category}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {p.brand}
                      </td>
                      <td className="px-4 py-3 text-right text-muted-foreground">
                        {formatIDR(Number(p.basePrice))}
                      </td>
                      <td className="px-4 py-3 text-right font-medium">
                        {formatIDR(Number(p.sellPrice))}
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={
                            p.status === "ACTIVE"
                              ? "success"
                              : p.status === "MAINTENANCE"
                                ? "warning"
                                : "secondary"
                          }
                        >
                          {p.status}
                        </Badge>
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
