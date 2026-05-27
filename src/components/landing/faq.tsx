import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const FAQS = [
  {
    q: "Berapa lama transaksi diproses?",
    a: "Sebagian besar transaksi selesai dalam hitungan detik setelah pembayaran terverifikasi. Beberapa produk PPOB seperti tagihan listrik dapat memerlukan waktu sedikit lebih lama tergantung sistem provider.",
  },
  {
    q: "Apa yang terjadi jika transaksi gagal?",
    a: "Saldo Anda akan otomatis dikembalikan secara penuh ke akun. Kami menerapkan sistem refund otomatis tanpa perlu komplain manual.",
  },
  {
    q: "Metode pembayaran apa saja yang didukung?",
    a: "Kami mendukung pembayaran via QRIS, Virtual Account semua bank besar, e-wallet (OVO, DANA, GoPay, ShopeePay), kartu kredit, serta saldo internal aplikasi.",
  },
  {
    q: "Apakah harga selalu sama dengan harga di aplikasi resmi?",
    a: "Harga kami kompetitif dan transparan. Setiap nominal menampilkan harga akhir yang harus dibayarkan, tanpa biaya tersembunyi.",
  },
  {
    q: "Bagaimana cara mendapat bantuan jika ada masalah?",
    a: "Tim dukungan kami tersedia 24/7. Anda dapat menghubungi kami via menu Bantuan di dashboard atau email ke support@btopup.id.",
  },
];

export function LandingFaq() {
  return (
    <section id="faq" className="py-20 sm:py-24">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Pertanyaan yang sering ditanyakan
          </h2>
          <p className="mt-3 text-muted-foreground">
            Jawaban singkat untuk pertanyaan paling umum.
          </p>
        </div>

        <div className="card-premium px-6">
          <Accordion type="single" collapsible className="w-full">
            {FAQS.map((f, i) => (
              <AccordionItem key={i} value={`item-${i}`}>
                <AccordionTrigger>{f.q}</AccordionTrigger>
                <AccordionContent>{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </section>
  );
}
