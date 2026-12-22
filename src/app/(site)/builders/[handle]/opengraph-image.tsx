import { ImageResponse } from "next/og";

import { SLASH_PATH } from "@/components/brand/logo";
import { getBuilder } from "@/lib/api/builders";

export const alt = "Builder profile on Spaces";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const revalidate = 3600;

/** Their photo as a data URL, or null: a slow or broken photo must not break the card. */
async function photo(url: string) {
  if (!url.startsWith("https://")) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(2500) });
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !/^image\/(png|jpe?g|webp|gif)/.test(type)) return null;
    const buf = await res.arrayBuffer();
    if (buf.byteLength > 2_000_000) return null;
    return `data:${type};base64,${Buffer.from(buf).toString("base64")}`;
  } catch {
    return null;
  }
}

const Mark = () => (
  <svg width="58" height="40" viewBox="32 54 408 280" fill="none">
    <g stroke="#04aeb7" strokeWidth="20" strokeLinecap="round" strokeLinejoin="round">
      <path d="M169 74 L52 192 L170 310 L170 255" />
      <path d="M303 74 L420 176 L303 277 L340 311" />
    </g>
    <path d={SLASH_PATH} fill="#ef5a1f" />
    <circle cx="158.5" cy="185" r="27.5" fill="#1d1d1f" />
    <circle cx="310.5" cy="185" r="27.5" fill="#1d1d1f" />
  </svg>
);

/** 1200×630 link preview for /@handle: photo, name, headline, stats and badges. */
export default async function Image({ params }: { params: Promise<{ handle: string }> }) {
  const p = await getBuilder((await params).handle);
  const img = p ? await photo(p.image) : null;
  const name = p?.name ?? "Builder on Spaces";
  const stats = p
    ? [
        [p.stats.events, p.stats.events === 1 ? "event" : "events"],
        [p.stats.projects, p.stats.projects === 1 ? "project" : "projects"],
        [p.stats.wins, p.stats.wins === 1 ? "win" : "wins"],
        [p.stats.certificates, p.stats.certificates === 1 ? "certificate" : "certificates"],
      ]
    : [];
  const badges = (p?.badges ?? []).slice(0, 4);
  const sub = p ? [p.headline, p.city].filter(Boolean).join(" · ") : "";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          backgroundColor: "#f5f5f7",
          backgroundImage:
            "radial-gradient(circle at 100% 0%, rgba(255,120,60,0.34), rgba(255,120,60,0) 55%), radial-gradient(circle at 0% 100%, rgba(40,170,190,0.22), rgba(40,170,190,0) 50%)",
          color: "#1d1d1f",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 28, fontWeight: 600 }}
        >
          <Mark />
          Spaces
          <span style={{ display: "flex", color: "rgba(29,29,31,0.5)", fontWeight: 500 }}>
            by Geek Room
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
          {img ? (
            <img
              src={img}
              alt=""
              width={180}
              height={180}
              style={{ borderRadius: 999, objectFit: "cover", border: "6px solid #ffffff" }}
            />
          ) : (
            <div
              style={{
                width: 180,
                height: 180,
                borderRadius: 999,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: "#f4511b",
                color: "#ffffff",
                fontSize: 84,
                fontWeight: 700,
              }}
            >
              {name.trim().charAt(0).toUpperCase()}
            </div>
          )}
          <div style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 820 }}>
            <div
              style={{
                display: "flex",
                fontSize: name.length > 22 ? 64 : 80,
                fontWeight: 700,
                letterSpacing: "-0.04em",
                lineHeight: 1,
              }}
            >
              {name}
            </div>
            {p ? (
              <div
                style={{ display: "flex", fontSize: 30, color: "#f4511b", fontWeight: 600 }}
              >{`@${p.handle}`}</div>
            ) : null}
            {sub ? (
              <div style={{ display: "flex", fontSize: 28, color: "rgba(29,29,31,0.65)" }}>
                {sub.slice(0, 70)}
              </div>
            ) : null}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: 44 }}>
            {stats.map(([n, label]) => (
              <div key={label} style={{ display: "flex", flexDirection: "column" }}>
                <span
                  style={{
                    display: "flex",
                    fontSize: 56,
                    fontWeight: 700,
                    letterSpacing: "-0.03em",
                  }}
                >
                  {String(n)}
                </span>
                <span style={{ display: "flex", fontSize: 24, color: "rgba(29,29,31,0.6)" }}>
                  {label}
                </span>
              </div>
            ))}
          </div>
          <div
            style={{
              display: "flex",
              gap: 10,
              flexWrap: "wrap",
              justifyContent: "flex-end",
              maxWidth: 520,
            }}
          >
            {badges.map((b) => (
              <span
                key={b.key}
                style={{
                  display: "flex",
                  fontSize: 22,
                  fontWeight: 600,
                  padding: "8px 16px",
                  borderRadius: 999,
                  backgroundColor: "#ffffff",
                  border: "2px solid rgba(244,81,27,0.35)",
                  color: "#c2410c",
                }}
              >
                {b.label}
              </span>
            ))}
          </div>
        </div>
      </div>
    ),
    size,
  );
}
