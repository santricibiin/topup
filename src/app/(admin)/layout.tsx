import { redirect } from "next/navigation";
import { auth } from "@/lib/session";
import { AdminShell } from "@/components/admin/shell";

export default async function AdminGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login?callbackUrl=/admin/dashboard");
  }
  if (session.user.role !== "ADMIN" && session.user.role !== "SUPER_ADMIN") {
    redirect("/dashboard");
  }
  return <AdminShell>{children}</AdminShell>;
}
