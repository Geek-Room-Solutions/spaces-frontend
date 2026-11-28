import type { Metadata } from "next";
import { Anybody, JetBrains_Mono, Schibsted_Grotesk } from "next/font/google";

import { cn } from "@/lib/utils";

const schibsted = Schibsted_Grotesk({
  subsets: ["latin"],
  variable: "--font-schibsted",
  display: "swap",
});
const anybody = Anybody({
  subsets: ["latin"],
  variable: "--font-anybody",
  axes: ["wdth"],
  display: "swap",
});
const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Organizer", template: "%s · Organizer | Geek Space" },
  robots: { index: false, follow: false },
};

/**
 * The organizer console keeps its original look: always dark (the `dark` class re-scopes the
 * colour tokens) and its own type, whatever theme the public site is in.
 */
export default function ConsoleLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      data-console=""
      className={cn(
        "dark bg-ink text-paper min-h-dvh font-sans [--app-display:var(--font-anybody)] [--app-mono:var(--font-jetbrains)] [--app-sans:var(--font-schibsted)]",
        schibsted.variable,
        anybody.variable,
        jetbrains.variable,
      )}
    >
      {children}
    </div>
  );
}
