"use client";

import { cn } from "@/lib/utils";
import { useSidebar } from "@/store/sidebar.store";
import { DashboardSidebar } from "@/components/dashboard/sidebar";
import { DashboardTopbar } from "@/components/dashboard/topbar";

interface DashboardShellProps {
  balance?: number;
  children: React.ReactNode;
}

/**
 * Dashboard shell layout (client) - manages width based on sidebar state.
 * Uses h-screen + overflow-hidden to forbid the global vertical scrollbar
 * (per design rules); inner content scrolls inside its own container.
 */
export function DashboardShell({ balance, children }: DashboardShellProps) {
  const { collapsed } = useSidebar();
  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      <DashboardSidebar />
      <div
        className={cn(
          "flex h-full min-w-0 flex-1 flex-col transition-[margin] duration-300",
          // Padding-left to leave room for sidebar (desktop only)
          collapsed ? "lg:pl-[72px]" : "lg:pl-64",
        )}
      >
        <DashboardTopbar balance={balance} />
        <main className="no-scrollbar flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
