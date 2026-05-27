import Link from "next/link";
import { APP_CONFIG } from "@/constants";

export function LandingFooter() {
  return (
    <footer className="border-t border-border/60 py-10">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-sm text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground text-xs font-bold">
            B
          </div>
          <span>
            &copy; {new Date().getFullYear()} {APP_CONFIG.name}. All rights
            reserved.
          </span>
        </div>
        <nav className="flex items-center gap-6">
          <Link href="/login" className="hover:text-foreground">
            Masuk
          </Link>
          <Link href="/register" className="hover:text-foreground">
            Daftar
          </Link>
          <a href="mailto:support@btopup.id" className="hover:text-foreground">
            Bantuan
          </a>
        </nav>
      </div>
    </footer>
  );
}
