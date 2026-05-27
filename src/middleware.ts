import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

/**
 * Route protection:
 * - /dashboard, /topup, /transactions, /profile  -> require auth
 * - /admin                                       -> require ADMIN or SUPER_ADMIN
 *
 * Public:
 * - /                  (landing)
 * - /login, /register
 * - /api/auth/*        (NextAuth)
 * - /api/webhook/*     (Duitku, Digiflazz)
 */

export default withAuth(
  function middleware(req) {
    const { pathname } = req.nextUrl;
    const token = req.nextauth.token;

    // Admin guard
    if (pathname.startsWith("/admin")) {
      if (!token || (token.role !== "ADMIN" && token.role !== "SUPER_ADMIN")) {
        const url = req.nextUrl.clone();
        url.pathname = "/login";
        url.searchParams.set("callbackUrl", pathname);
        return NextResponse.redirect(url);
      }
    }

    // If user already logged in, keep them away from /login & /register
    if ((pathname === "/login" || pathname === "/register") && token) {
      const url = req.nextUrl.clone();
      url.pathname = "/dashboard";
      return NextResponse.redirect(url);
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        const { pathname } = req.nextUrl;
        const isPublic =
          pathname === "/" ||
          pathname.startsWith("/login") ||
          pathname.startsWith("/register") ||
          pathname.startsWith("/api/auth") ||
          pathname.startsWith("/api/webhook") ||
          pathname.startsWith("/_next") ||
          pathname.startsWith("/favicon") ||
          pathname.startsWith("/images");
        if (isPublic) return true;
        return !!token;
      },
    },
  },
);

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/topup/:path*",
    "/transactions/:path*",
    "/profile/:path*",
    "/admin/:path*",
    "/login",
    "/register",
  ],
};
