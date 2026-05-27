# BTopup

Website Topup PPOB & Game produksi siap pakai dengan integrasi Digiflazz (H2H) dan Duitku (Payment Gateway).

## Stack

- Next.js 14 (App Router) + TypeScript strict mode
- Tailwind CSS + komponen Shadcn UI
- Prisma ORM (MySQL)
- NextAuth (credentials + JWT)
- Zod untuk validasi
- Sonner untuk toast notification
- Zustand untuk state UI (sidebar)

## Arsitektur Singkat

```
src/
  app/
    (landing)/          - Landing page publik
    (auth)/             - Login & register
    (dashboard)/        - Halaman user (butuh auth)
    (admin)/            - Panel admin (butuh role ADMIN/SUPER_ADMIN)
    api/
      auth/             - NextAuth & register
      topup/            - Order & status
      payment/          - (Duitku invoicing tergabung di topup/order)
      webhook/          - Webhook Duitku & Digiflazz (signature-verified)
      admin/            - Sinkronisasi produk
  components/
    ui/                 - Shadcn primitives
    landing/, auth/, dashboard/, admin/, topup/
  lib/                  - prisma, auth, session, utils
  services/             - digiflazz.service.ts, duitku.service.ts
  schemas/              - Zod schemas (auth, topup, admin)
  types/                - Tipe Digiflazz, Duitku, NextAuth
  store/                - Zustand store (sidebar)
  constants/            - Konfigurasi app, kategori produk
prisma/
  schema.prisma         - Skema MySQL (User, Balance, BalanceMutation,
                          Product, Transaction, PaymentGatewayLog, dll)
  seed.ts               - Seed admin/user/produk demo
```

## Prinsip Keamanan

- Setiap pemotongan saldo + pembuatan invoice dibungkus `prisma.$transaction()` dengan optimistic locking via field `version`.
- Kegagalan dari Digiflazz otomatis memicu refund saldo.
- Webhook Duitku diverifikasi dengan signature MD5: `MD5(merchantCode + amount + merchantOrderId + apiKey)` sebelum status apa pun diubah.
- Webhook Digiflazz diverifikasi via header `x-hub-signature` (HMAC-SHA1).
- Validasi input pakai Zod di setiap API route.
- Semua kredensial dibaca dari `process.env` (tidak ada hardcode).

## Setup

1. Clone & install
   ```bash
   npm install
   ```

2. Salin environment
   ```bash
   cp .env.example .env
   ```
   Lalu isi `DATABASE_URL`, `NEXTAUTH_SECRET`, kredensial Digiflazz & Duitku.

3. Generate client + push schema ke MySQL
   ```bash
   npm run db:push
   ```

4. Seed data demo (admin + user + produk)
   ```bash
   npm run db:seed
   ```

5. Jalankan dev server
   ```bash
   npm run dev
   ```

   Buka http://localhost:3000

## Kredensial Demo

| Role        | Email              | Password    |
|-------------|--------------------|-------------|
| Super Admin | admin@btopup.id    | Admin@1234  |
| User        | user@btopup.id     | User@1234   |

Akun user demo memiliki saldo Rp 100.000 untuk testing.

## Sinkronisasi Produk

Login sebagai admin lalu buka `/admin/sync` (atau `/admin/products`) dan klik "Sinkronkan dari Digiflazz". Aksi ini menarik price list terbaru dari Digiflazz dan melakukan upsert ke tabel `Product` (markup default +5%).

## Webhook URL

Konfigurasi di portal masing-masing provider:

- Duitku Callback URL: `https://<domain>/api/webhook/duitku`
- Digiflazz Webhook URL: `https://<domain>/api/webhook/digiflazz`

## Scripts Penting

- `npm run dev` - Dev server
- `npm run build` - Build produksi
- `npm run db:push` - Sinkronisasi schema ke database (dev)
- `npm run db:migrate` - Buat migration formal
- `npm run db:studio` - Prisma Studio
- `npm run db:seed` - Seed demo data
