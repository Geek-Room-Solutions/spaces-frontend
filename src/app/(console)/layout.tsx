import type { Metadata } from "next";
import { cookies } from "next/headers";

import { CONSOLE_THEME_COOKIE, parseConsoleTheme } from "@/lib/console-theme";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: { default: "Organizer", template: "%s · Organizer | Geek Space" },
  robots: { index: false, follow: false },
};

/**
 * The organizer console, in the platform's own type (Geist). It has its own light/dark choice
 * (dark by default, saved in a cookie); the class re-scopes the colour tokens, so the public
 * site's theme never leaks in.
 */
export default async function ConsoleLayout({ children }: { children: React.ReactNode }) {
  const theme = parseConsoleTheme((await cookies()).get(CONSOLE_THEME_COOKIE)?.value);
  return (
    <div data-console="" className={cn(theme, "bg-ink text-paper min-h-dvh font-sans antialiased")}>
      {children}
    </div>
  );
}
