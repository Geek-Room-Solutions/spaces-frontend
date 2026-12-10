import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import { RevealObserver } from "@/components/shared/reveal-observer";
import { siteConfig } from "@/config/site";
import { HOME_TITLE, ogImageUrl } from "@/lib/seo";
import { THEME_STORAGE_KEY } from "@/lib/theme";
import { cn } from "@/lib/utils";

import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });
const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

/**
 * Runs before first paint: marks JS as available (for scroll reveals) and applies a saved dark
 * choice so it never flashes light. Light is the default;
 * we deliberately ignore the OS setting until the visitor picks a theme.
 */
const themeScript = `document.documentElement.classList.add("js");try{if(localStorage.getItem("${THEME_STORAGE_KEY}")==="dark"){document.documentElement.classList.add("dark")}}catch(e){}`;

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: `${siteConfig.name} by ${siteConfig.organization}: Hackathons, Programs & Builder Community`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.shortName,
  keywords: [
    "Spaces",
    "Spaces by Geek Room",
    "Geek Room",
    "hackathon",
    "hackathons India",
    "vibe-a-thon",
    "developer community",
    "hiring hackathon",
    "Code Cubicle",
    "Code Kshetra",
  ],
  // Defaults for pages without their own (sign-in, dashboards); indexable pages use pageMetadata.
  openGraph: {
    type: "website",
    siteName: siteConfig.name,
    locale: "en_IN",
    title: siteConfig.name,
    description: siteConfig.description,
    images: [{ url: ogImageUrl(HOME_TITLE), width: 1200, height: 630, alt: siteConfig.name }],
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.name,
    description: siteConfig.description,
    images: [ogImageUrl(HOME_TITLE)],
  },
  formatDetection: { telephone: false, address: false, email: false },
  category: "technology",
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#f5f5f7",
  colorScheme: "light dark",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={cn(geist.variable, geistMono.variable)} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        {children}
        <RevealObserver />
      </body>
    </html>
  );
}
