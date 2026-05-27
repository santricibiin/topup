import Link from "next/link";
import { APP_CONFIG } from "@/constants";

interface AuthLayoutProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

/**
 * Two-column auth layout. Left: form. Right: brand panel (hidden on mobile).
 * Minimalist; no rainbow gradient.
 */
export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: AuthLayoutProps) {
  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
      {/* Form side */}
      <div className="flex flex-col px-6 py-10 sm:px-12 lg:px-20">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold">
            B
          </div>
          <span className="text-base font-semibold tracking-tight">
            {APP_CONFIG.name}
          </span>
        </Link>

        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center">
          <div className="mb-8">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              {title}
            </h1>
            {subtitle ? (
              <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>
            ) : null}
          </div>

          {children}

          {footer ? <div className="mt-6 text-sm">{footer}</div> : null}
        </div>

        <div className="text-xs text-muted-foreground">
          &copy; {new Date().getFullYear()} {APP_CONFIG.name}
        </div>
      </div>

      {/* Brand side */}
      <div className="relative hidden overflow-hidden border-l border-border/60 bg-secondary/40 lg:block">
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(40% 40% at 50% 30%, hsl(var(--primary) / 0.12), transparent 70%)",
          }}
        />
        <div className="relative z-10 flex h-full flex-col items-start justify-end p-12">
          <h2 className="max-w-md text-balance text-3xl font-semibold tracking-tight">
            Topup Game & PPOB tanpa drama.
          </h2>
          <p className="mt-3 max-w-md text-sm text-muted-foreground">
            Saldo aman dengan ACID transaction, refund otomatis, dan
            pembayaran terverifikasi tanpa hambatan.
          </p>
        </div>
      </div>
    </div>
  );
}
