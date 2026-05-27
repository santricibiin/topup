import Link from "next/link";
import { ArrowRight, ShieldCheck, Zap, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";

export function LandingHero() {
  return (
    <section className="relative overflow-hidden">
      {/* Subtle radial spotlight - NOT a rainbow gradient */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(60% 50% at 50% 0%, hsl(var(--primary) / 0.08), transparent 70%)",
        }}
      />

      <div className="mx-auto max-w-7xl px-4 pb-20 pt-20 sm:px-6 sm:pt-28 lg:px-8 lg:pt-32">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-border/70 bg-secondary/50 px-3 py-1 text-xs font-medium text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-success" />
            Layanan aktif 24 jam
          </div>

          <h1 className="text-balance text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
            Topup Game & PPOB,{" "}
            <span className="text-primary">cepat dan aman.</span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
            Pulsa, paket data, token PLN, e-money, dan voucher game favoritmu
            tersedia dalam satu tempat. Proses singkat, harga jelas, transaksi
            terlindungi.
          </p>

          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button asChild size="lg" className="min-w-44">
              <Link href="/register">
                Mulai sekarang
                <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="min-w-44">
              <Link href="/login">Masuk</Link>
            </Button>
          </div>

          {/* Trust badges */}
          <div className="mt-14 grid grid-cols-1 gap-4 text-left sm:grid-cols-3">
            {[
              {
                icon: Zap,
                title: "Instan",
                desc: "Sebagian besar transaksi selesai di bawah 30 detik.",
              },
              {
                icon: ShieldCheck,
                title: "Terlindungi",
                desc: "Saldo otomatis kembali bila transaksi gagal.",
              },
              {
                icon: Wallet,
                title: "Banyak metode bayar",
                desc: "QRIS, Virtual Account, e-wallet, dan saldo.",
              },
            ].map((f) => (
              <div
                key={f.title}
                className="card-premium p-5"
              >
                <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <f.icon className="h-4 w-4" />
                </div>
                <div className="text-sm font-semibold">{f.title}</div>
                <p className="mt-1 text-sm text-muted-foreground">
                  {f.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
