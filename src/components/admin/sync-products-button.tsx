"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function SyncProductsButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleSync() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/sync-products", { method: "POST" });
      const data = (await res.json()) as {
        ok: boolean;
        upserted?: number;
        message?: string;
      };
      if (!res.ok || !data.ok) {
        toast.error(data.message ?? "Sinkronisasi gagal");
        return;
      }
      toast.success(`Berhasil. ${data.upserted ?? 0} produk diperbarui.`);
      router.refresh();
    } catch {
      toast.error("Terjadi kesalahan");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button onClick={handleSync} disabled={loading} className="gap-2">
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <RefreshCw className="h-4 w-4" />
      )}
      Sinkronkan dari Digiflazz
    </Button>
  );
}
