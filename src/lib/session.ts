import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

/**
 * Helper to read the current authenticated session inside server components,
 * server actions, and route handlers.
 */
export const auth = () => getServerSession(authOptions);

export async function requireUser() {
  const session = await auth();
  if (!session?.user) {
    throw new Error("UNAUTHORIZED");
  }
  return session.user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN" && user.role !== "SUPER_ADMIN") {
    throw new Error("FORBIDDEN");
  }
  return user;
}
