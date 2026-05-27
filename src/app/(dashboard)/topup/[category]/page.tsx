import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { auth } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { resolveCategorySlug } from "@/constants/categories";
import { TopupFlow } from "@/components/topup/topup-flow";

interface PageProps {
  params: { category: string };
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const cat = resolveCategorySlug(params.category);
  return {
    title: cat ? `Top Up ${cat.label}` : "Top Up",
    description: cat?.description,
  };
}

export default async function TopupCategoryPage({ params }: PageProps) {
  const cat = resolveCategorySlug(params.category);
  if (!cat) notFound();

  const session = await auth();
  const userId = session!.user.id;

  const [products, balance] = await Promise.all([
    prisma.product.findMany({
      where: { category: cat.enum, status: "ACTIVE" },
      orderBy: [{ brand: "asc" }, { sellPrice: "asc" }],
      select: {
        id: true,
        sku: true,
        name: true,
        brand: true,
        type: true,
        sellPrice: true,
        basePrice: true,
        status: true,
        description: true,
      },
    }),
    prisma.balance.findUnique({
      where: { userId },
      select: { amount: true },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Top Up {cat.label}
        </h1>
        <p className="text-sm text-muted-foreground">{cat.description}</p>
      </div>

      <TopupFlow
        category={cat}
        userBalance={Number(balance?.amount ?? 0)}
        products={products.map((p) => ({
          ...p,
          sellPrice: Number(p.sellPrice),
          basePrice: Number(p.basePrice),
        }))}
      />
    </div>
  );
}
