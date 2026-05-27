import { redirect } from "next/navigation";
import { auth } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { DashboardShell } from "@/components/dashboard/shell";

export default async function DashboardGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  const balance = await prisma.balance.findUnique({
    where: { userId: session.user.id },
    select: { amount: true },
  });

  return (
    <DashboardShell balance={Number(balance?.amount ?? 0)}>
      {children}
    </DashboardShell>
  );
}
