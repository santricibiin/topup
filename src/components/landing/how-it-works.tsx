const STEPS = [
  {
    n: "01",
    title: "Pilih layanan",
    desc: "Tentukan produk yang ingin dibeli, lalu masukkan nomor atau ID akun.",
  },
  {
    n: "02",
    title: "Pilih nominal",
    desc: "Lihat semua nominal yang tersedia beserta harganya secara transparan.",
  },
  {
    n: "03",
    title: "Bayar & terima",
    desc: "Pilih metode pembayaran. Produk otomatis terkirim setelah berhasil.",
  },
];

export function LandingHowItWorks() {
  return (
    <section id="cara-kerja" className="py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Tiga langkah, selesai.
          </h2>
          <p className="mt-3 text-muted-foreground">
            Tidak ada formulir panjang, tidak ada langkah yang membingungkan.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {STEPS.map((s) => (
            <div key={s.n} className="card-premium relative p-6">
              <div className="absolute right-6 top-6 text-xs font-mono text-muted-foreground/60">
                {s.n}
              </div>
              <div className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground text-sm font-semibold">
                {s.n}
              </div>
              <div className="mt-1 text-base font-semibold">{s.title}</div>
              <p className="mt-2 text-sm text-muted-foreground">{s.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
