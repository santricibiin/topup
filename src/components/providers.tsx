"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import { type ThemeProviderProps } from "next-themes";
import { SessionProvider } from "next-auth/react";
import { Toaster } from "sonner";

interface ProvidersProps extends ThemeProviderProps {
  children: React.ReactNode;
}

/**
 * Global providers wrapper:
 *  - NextAuth SessionProvider
 *  - next-themes for light/dark
 *  - Sonner toaster (notifications)
 */
export function Providers({ children, ...props }: ProvidersProps) {
  return (
    <SessionProvider>
      <NextThemesProvider
        attribute="class"
        defaultTheme="dark"
        enableSystem={false}
        disableTransitionOnChange
        {...props}
      >
        {children}
        <Toaster
          position="top-right"
          richColors
          closeButton
          theme="system"
          toastOptions={{
            classNames: {
              toast: "card-premium",
            },
          }}
        />
      </NextThemesProvider>
    </SessionProvider>
  );
}
