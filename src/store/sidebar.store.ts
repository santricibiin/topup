"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * Sidebar UI store. Collapsed state is persisted to localStorage so the
 * choice survives a refresh. The mobile drawer state is ephemeral.
 */
interface SidebarState {
  collapsed: boolean;
  mobileOpen: boolean;
  toggleCollapsed: () => void;
  setCollapsed: (v: boolean) => void;
  toggleMobile: () => void;
  setMobileOpen: (v: boolean) => void;
}

export const useSidebar = create<SidebarState>()(
  persist(
    (set) => ({
      collapsed: false,
      mobileOpen: false,
      toggleCollapsed: () =>
        set((s) => ({ collapsed: !s.collapsed })),
      setCollapsed: (v) => set({ collapsed: v }),
      toggleMobile: () => set((s) => ({ mobileOpen: !s.mobileOpen })),
      setMobileOpen: (v) => set({ mobileOpen: v }),
    }),
    {
      name: "btopup.sidebar",
      partialize: (s) => ({ collapsed: s.collapsed }),
    },
  ),
);
