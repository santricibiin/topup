import "next-auth";
import "next-auth/jwt";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email: string;
      name: string;
      username: string;
      role: "USER" | "ADMIN" | "SUPER_ADMIN" | string;
      status: "ACTIVE" | "SUSPENDED" | "BANNED" | string;
      image?: string | null;
    };
  }

  interface User {
    id: string;
    email: string;
    name: string;
    username: string;
    role: string;
    status: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: string;
    username: string;
    status: string;
  }
}
