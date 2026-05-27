import { redirect } from "next/navigation";
import { auth } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import type { Metadata } from "next";
import { Card, CardContent } from "@/components/ui/card";
import { formatIDR, formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Profil" };

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const [user, balance, mutations] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        name: true,
        email: true,
        username: true,
        phone: true,
        role: true,
        status: true,
        createdAt: true,
        lastLoginAt: true,
      },
    }),
    prisma.balance.findUnique({
      where: { userId: session.user.id },
      select: { amount: true },
    }),
    prisma.balanceMutation.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        type: true,
        amount: true,
        balanceAfter: true,
        description: true,
        createdAt: true,
      },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Profil</h1>
        <p className="text-sm text-muted-foreground">
          Informasi akun dan riwayat saldo.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardContent className="space-y-3 p-6 text-sm">
            <p className="text-sm font-semibold">Akun</p>
            <Row label="Nama" value={user?.name ?? "-"} />
            <Row label="Username" value={user?.username ?? "-"} />
            <Row label="Email" value={user?.email ?? "-"} />
            <Row label="Telepon" value={user?.phone ?? "-"} />
            <Row label="Peran" value={user?.role ?? "-"} />
            <Row label="Status" value={user?.status ?? "-"} />
            <Row
              label="Bergabung"
              value={user ? formatDate(user.createdAt) : "-"}
            />
            <Row
              label="Login terakhir"
              value={user?.lastLoginAt ? formatDate(user.lastLoginAt) : "-"}
            />
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardContent className="p-0">
            <div className="flex items-center justify-between border-b border-border/60 px-5 py-4">
              <p className="text-sm font-semibold">Mutasi saldo terbaru</p>
              <span className="text-sm font-medium">
                Saldo: {formatIDR(Number(balance?.amount ?? 0))}
              </span>
            </div>
            {mutations.length === 0 ? (
              <p className="px-5 py-12 text-center text-sm text-muted-foreground">
                Belum ada mutasi saldo.
              </p>
            ) : (
              <ul className="divide-y divide-border/60">
                {mutations.map((m) => {
                  const negative = Number(m.amount) < 0;
                  return (
                    <li
                      key={m.id}
                      className="flex items-center justify-between gap-4 px-5 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {m.description}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {m.type} · {formatDate(m.createdAt)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p
                          className={`text-sm font-semibold ${negative ? "text-destructive" : "text-success"}`}
                        >
                          {negative ? "-" : "+"}
                          {formatIDR(Math.abs(Number(m.amount)))}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Saldo: {formatIDR(Number(m.balanceAfter))}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-border/40 pb-2 last:border-0 last:pb-0">
      <span className="text-muted-foreground">{label}</span>
      <span className="truncate font-medium">{value}</span>
    </div>
  );
}
