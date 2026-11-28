import { ImageResponse } from "next/og";

import { SLASH_PATH } from "@/components/brand/logo";
import { siteConfig } from "@/config/site";

/**
 * 1200×630 social card: the page title on the light Geek Space backdrop. Output depends only on
 * the query string, so CDNs and link-preview bots cache it for good.
 */
export function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const title = (searchParams.get("title") ?? siteConfig.name).slice(0, 110);
  const eyebrow = (
    searchParams.get("eyebrow") ?? `${siteConfig.name} by ${siteConfig.organization}`
  ).slice(0, 60);
  const size = title.length > 60 ? 64 : title.length > 32 ? 80 : 96;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          backgroundColor: "#f5f5f7",
          backgroundImage:
            "radial-gradient(circle at 100% 0%, rgba(255,120,60,0.32), rgba(255,120,60,0) 55%), radial-gradient(circle at 0% 100%, rgba(40,170,190,0.22), rgba(40,170,190,0) 50%)",
          color: "#1d1d1f",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 30, fontWeight: 600 }}
        >
          <svg width="64" height="44" viewBox="32 54 408 280" fill="none">
            <g stroke="#04aeb7" strokeWidth="20" strokeLinecap="round" strokeLinejoin="round">
              <path d="M169 74 L52 192 L170 310 L170 255" />
              <path d="M303 74 L420 176 L303 277 L340 311" />
            </g>
            <path d={SLASH_PATH} fill="#ef5a1f" />
            <circle cx="158.5" cy="185" r="27.5" fill="#1d1d1f" />
            <circle cx="310.5" cy="185" r="27.5" fill="#1d1d1f" />
          </svg>
          {siteConfig.name}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 28, color: "#f4511b", fontWeight: 600 }}>{eyebrow}</div>
          <div
            style={{ fontSize: size, fontWeight: 700, letterSpacing: "-0.04em", lineHeight: 1.02 }}
          >
            {title}
          </div>
        </div>
        <div style={{ fontSize: 26, color: "rgba(29,29,31,0.6)" }}>
          Hackathons · Vibe-a-thons · Meetups · Hiring challenges
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: { "Cache-Control": "public, max-age=86400, s-maxage=31536000, immutable" },
    },
  );
}
