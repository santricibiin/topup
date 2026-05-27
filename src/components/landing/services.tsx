import {
  Smartphone,
  Wifi,
  Gamepad2,
  Zap,
  CreditCard,
  Tv,
  Ticket,
  CircleDollarSign,
} from "lucide-react";

const SERVICES = [
  { icon: Smartphone, label: "Pulsa", desc: "Semua operator" },
  { icon: Wifi, label: "Paket Data", desc: "Internet harian/bulanan" },
  { icon: Gamepad2, label: "Voucher Game", desc: "ML, FF, Genshin, dll" },
  { icon: Zap, label: "Token PLN", desc: "Listrik prabayar" },
  { icon: CreditCard, label: "E-Money", desc: "OVO, DANA, GoPay" },
  { icon: Tv, label: "Streaming", desc: "Netflix, Vidio, Disney+" },
  { icon: Ticket, label: "Voucher", desc: "Google Play, Steam" },
  { icon: CircleDollarSign, label: "PPOB", desc: "PDAM, BPJS, internet" },
];

export function LandingServices() {
  return (
    <section id="layanan" className="py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Layanan lengkap dalam satu aplikasi
          </h2>
          <p className="mt-3 text-muted-foreground">
            Dirancang sederhana agar kamu bisa selesai dalam tiga langkah.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {SERVICES.map((s) => (
            <div
              key={s.label}
              className="card-premium group flex flex-col gap-3 p-5 transition-all hover:-translate-y-0.5 hover:border-primary/40"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <s.icon className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-semibold">{s.label}</div>
                <p className="text-xs text-muted-foreground">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
