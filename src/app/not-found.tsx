import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-border/70 bg-secondary/50 px-3 py-1 text-xs font-medium text-muted-foreground">
        404
      </div>
      <h1 className="mb-3 text-3xl font-semibold tracking-tight sm:text-4xl">
        Halaman tidak ditemukan
      </h1>
      <p className="mb-8 max-w-md text-sm text-muted-foreground">
        Halaman yang kamu cari sudah dipindahkan atau tidak ada. Coba kembali
        ke beranda atau dashboard.
      </p>
      <div className="flex gap-3">
        <Button asChild>
          <Link href="/">Ke beranda</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/dashboard">Dashboard</Link>
        </Button>
      </div>
    </div>
  );
}
