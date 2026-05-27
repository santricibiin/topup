import { PrismaClient, Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

/**
 * Seed script.
 * Usage: npm run db:seed
 *
 * Creates:
 *  - 1 SUPER_ADMIN account (admin@btopup.id / Admin@1234)
 *  - 1 USER account (user@btopup.id / User@1234) with Rp 100.000 balance
 *  - Sample products in PULSA, GAME, PLN categories
 */

const SAMPLE_PRODUCTS: Array<{
  sku: string;
  name: string;
  category: "PULSA" | "GAME" | "PLN" | "PAKET_DATA" | "EMONEY";
  brand: string;
  type: string;
  basePrice: number;
}> = [
  { sku: "TSEL5", name: "Telkomsel 5.000", category: "PULSA", brand: "Telkomsel", type: "Pulsa", basePrice: 5500 },
  { sku: "TSEL10", name: "Telkomsel 10.000", category: "PULSA", brand: "Telkomsel", type: "Pulsa", basePrice: 10500 },
  { sku: "TSEL20", name: "Telkomsel 20.000", category: "PULSA", brand: "Telkomsel", type: "Pulsa", basePrice: 20500 },
  { sku: "XL10", name: "XL 10.000", category: "PULSA", brand: "XL", type: "Pulsa", basePrice: 10300 },
  { sku: "XL25", name: "XL 25.000", category: "PULSA", brand: "XL", type: "Pulsa", basePrice: 25300 },
  { sku: "ML86", name: "Mobile Legends 86 Diamond", category: "GAME", brand: "Mobile Legends", type: "Diamond", basePrice: 22000 },
  { sku: "ML172", name: "Mobile Legends 172 Diamond", category: "GAME", brand: "Mobile Legends", type: "Diamond", basePrice: 43000 },
  { sku: "FF70", name: "Free Fire 70 Diamond", category: "GAME", brand: "Free Fire", type: "Diamond", basePrice: 10500 },
  { sku: "FF140", name: "Free Fire 140 Diamond", category: "GAME", brand: "Free Fire", type: "Diamond", basePrice: 21000 },
  { sku: "PLN20", name: "Token PLN 20.000", category: "PLN", brand: "PLN", type: "Token", basePrice: 21500 },
  { sku: "PLN50", name: "Token PLN 50.000", category: "PLN", brand: "PLN", type: "Token", basePrice: 51500 },
  { sku: "PLN100", name: "Token PLN 100.000", category: "PLN", brand: "PLN", type: "Token", basePrice: 101500 },
];

async function main() {
  console.log("Seeding database...");

  // 1. Admin
  const adminPass = await bcrypt.hash("Admin@1234", 12);
  const admin = await prisma.user.upsert({
    where: { email: "admin@btopup.id" },
    update: {},
    create: {
      name: "Super Admin",
      email: "admin@btopup.id",
      username: "superadmin",
      password: adminPass,
      role: "SUPER_ADMIN",
      status: "ACTIVE",
    },
  });
  await prisma.balance.upsert({
    where: { userId: admin.id },
    update: {},
    create: { userId: admin.id, amount: 0 },
  });

  // 2. User
  const userPass = await bcrypt.hash("User@1234", 12);
  const user = await prisma.user.upsert({
    where: { email: "user@btopup.id" },
    update: {},
    create: {
      name: "Demo User",
      email: "user@btopup.id",
      username: "demouser",
      password: userPass,
      role: "USER",
      status: "ACTIVE",
    },
  });
  await prisma.balance.upsert({
    where: { userId: user.id },
    update: {},
    create: { userId: user.id, amount: new Prisma.Decimal(100000) },
  });

  // 3. Sample products (markup +5%)
  for (const p of SAMPLE_PRODUCTS) {
    const sell = Math.round(p.basePrice * 1.05);
    await prisma.product.upsert({
      where: { sku: p.sku },
      update: {},
      create: {
        sku: p.sku,
        name: p.name,
        category: p.category,
        brand: p.brand,
        type: p.type,
        basePrice: new Prisma.Decimal(p.basePrice),
        sellPrice: new Prisma.Decimal(sell),
        status: "ACTIVE",
        sellerName: "Demo Seller",
        buyerSkuCode: p.sku,
        buyerProductStatus: true,
        sellerProductStatus: true,
        unlimitedStock: true,
      },
    });
  }

  console.log("Done.");
  console.log("------------------------------------------");
  console.log("Admin: admin@btopup.id  / Admin@1234");
  console.log("User : user@btopup.id   / User@1234");
  console.log("------------------------------------------");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
