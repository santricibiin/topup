import type { Metadata } from "next";
import { Card, CardContent } from "@/components/ui/card";
import { SyncProductsButton } from "@/components/admin/sync-products-button";

export const metadata: Metadata = { title: "Admin · Sinkronisasi" };

export default function AdminSyncPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Sinkronisasi</h1>
        <p className="text-sm text-muted-foreground">
          Tarik daftar produk terbaru langsung dari Digiflazz.
        </p>
      </div>

      <Card>
        <CardContent className="space-y-4 p-6">
          <p className="text-sm">
            Aksi ini akan menambah produk baru, memperbarui harga & status
            untuk produk yang sudah ada, namun tidak menghapus produk yang
            sudah hilang dari Digiflazz (untuk menjaga histori transaksi).
          </p>
          <SyncProductsButton />
        </CardContent>
      </Card>
    </div>
  );
}
