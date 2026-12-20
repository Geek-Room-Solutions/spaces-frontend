import { ImageResponse } from "next/og";

import { SLASH_PATH } from "@/components/brand/logo";
import { PATHS as FAGI_PATHS } from "@/components/future-agi-hacks/fagi-mark";

import { getEventDashboard } from "@/lib/api/registrations";
import { getSession } from "@/lib/auth";
import {
  DOOMSDAY_PASSES,
  doomsdayActive,
  doomsdayPassFilename,
  doomsdayPassNumber,
} from "@/lib/doomsday";
import { readPublicFile } from "@/server/public-file";

export const dynamic = "force-dynamic";

/** Artwork, font and logo, under public/ so the Cloudflare Worker can serve them. */
const ASSETS = "images/doomsday";
const IRON = "#c3cec8";
// Graftcode's mark (as in components/graft-hacks/graft-mark.tsx).
const GRAFT_PATHS = [
  "M2.12992 14.9388C0.82939 15.5891 0.0078125 16.9189 0.0078125 18.3734V25.6001L29.8758 10.6612C31.1763 10.0106 31.9979 8.68117 31.9979 7.22671V0L2.12992 14.9388Z",
  "M22.4029 22.6336C22.4029 24.2718 21.0753 25.6003 19.4371 25.6003H12.8058L0 32.0002H29.0265C30.6638 32.0002 31.991 30.6731 31.9923 29.0353L32.0005 15.9998L24.0429 19.9798C23.038 20.4824 22.4033 21.5096 22.4033 22.6331L22.4029 22.6336Z",
];

/** Each event's main partner, shown beside the Geek Room mark. */
function PartnerLogo({ slug, icit }: { slug: string; icit: string }) {
  const word = (text: string) => (
    <div style={{ display: "flex", fontSize: 17, letterSpacing: 2, color: "#eef3ef" }}>{text}</div>
  );
  if (slug === "future-agi-hacks")
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <svg width="26" height="26" viewBox="0 0 47 47" fill="none">
          {FAGI_PATHS.map((p) => (
            <path key={p.g} d={p.d} fill="#eef3ef" />
          ))}
        </svg>
        {word("FUTURE AGI")}
      </div>
    );
  if (slug === "graft-hacks")
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <svg width="24" height="24" viewBox="0 0 32 32" fill="none">
          <defs>
            <linearGradient
              id="g"
              x1="6.46"
              y1="29.33"
              x2="25.55"
              y2="-3.72"
              gradientUnits="userSpaceOnUse"
            >
              <stop stopColor="#E30B5A" />
              <stop offset="1" stopColor="#BA1499" />
            </linearGradient>
          </defs>
          {GRAFT_PATHS.map((d) => (
            <path key={d} d={d} fill="url(#g)" />
          ))}
        </svg>
        {word("GRAFTCODE")}
      </div>
    );
  // eslint-disable-next-line @next/next/no-img-element -- rendered by Satori, not the browser
  return <img src={icit} width={58} height={34} alt="" style={{ borderRadius: 4 }} />;
}

const W = 1200;
const H = 675;
const STUB = 150;

/**
 * The holder's Doomsday pass as a 1200×675 PNG: the event's own artwork with their name, for
 * registered participants of the three events in DOOMSDAY_PASSES, until the edition ends.
 * ?download=1 saves it as a file.
 */
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  if (!doomsdayActive()) return new Response("The Doomsday edition has ended.", { status: 410 });
  const { slug } = await params;
  const theme = DOOMSDAY_PASSES[slug];
  if (!theme) return new Response("No Doomsday pass for this event.", { status: 404 });
  const session = await getSession();
  if (!session) return new Response("Sign in to get your pass.", { status: 401 });
  const data = await getEventDashboard(slug, "overview");
  if (!data?.registration || !data.hackathon)
    return new Response("Only registered participants get a pass.", { status: 404 });

  const name = (session.user.name || "Builder").slice(0, 32);
  const event = data.hackathon.title.slice(0, 40);
  const number = doomsdayPassNumber(data.registration.id);
  const download = new URL(request.url).searchParams.get("download") === "1";
  const [cinzel, art, icit] = await Promise.all([
    readPublicFile(`${ASSETS}/Cinzel-Black.ttf`, request),
    readPublicFile(`${ASSETS}/${slug}.jpg`, request),
    readPublicFile(`${ASSETS}/icit.png`, request),
  ]);
  const a = theme.accent;
  const rivet = (style: Record<string, number>) => (
    <div
      style={{
        position: "absolute",
        width: 12,
        height: 12,
        borderRadius: 999,
        backgroundImage: "radial-gradient(circle at 35% 30%, #e8eee9, #59625d 55%, #1b1f1d)",
        boxShadow: "0 1px 2px rgba(0,0,0,0.8)",
        ...style,
      }}
    />
  );

  const image = new ImageResponse(
    (
      <div
        style={{
          width: W,
          height: H,
          display: "flex",
          position: "relative",
          backgroundColor: "#020403",
          color: "#eef3ef",
          fontFamily: "Cinzel",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- rendered by Satori, not the browser */}
        <img
          src={`data:image/jpeg;base64,${art.toString("base64")}`}
          width={W}
          height={H}
          style={{ position: "absolute", inset: 0, width: W, height: H, objectFit: "cover" }}
          alt=""
        />
        {/* Darken the left for the type, and vignette the edges. */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            backgroundImage:
              "linear-gradient(90deg, rgba(2,4,3,0.94) 0%, rgba(2,4,3,0.82) 38%, rgba(2,4,3,0.2) 70%, rgba(2,4,3,0.55) 100%)",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            backgroundImage:
              "radial-gradient(ellipse at 55% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.75) 100%)",
          }}
        />

        {/* Iron frame, rivets and the accent edge. */}
        <div
          style={{
            position: "absolute",
            top: 18,
            left: 18,
            right: 18,
            bottom: 18,
            display: "flex",
            borderRadius: 22,
            border: `2px solid ${a}`,
            opacity: 0.75,
          }}
        />
        <div
          style={{
            position: "absolute",
            top: 26,
            left: 26,
            right: 26,
            bottom: 26,
            display: "flex",
            borderRadius: 16,
            border: "1px solid rgba(195,206,200,0.22)",
          }}
        />
        {rivet({ top: 34, left: 34 })}
        {rivet({ top: 34, right: STUB + 18 })}
        {rivet({ bottom: 34, left: 34 })}
        {rivet({ bottom: 34, right: STUB + 18 })}

        {/* Credit for the licensed artwork. */}
        <div
          style={{
            position: "absolute",
            right: STUB + 40,
            bottom: 38,
            display: "flex",
            fontFamily: "sans-serif",
            fontSize: 12,
            letterSpacing: 2,
            color: "rgba(195,206,200,0.7)",
          }}
        >
          IMAGE SOURCE: MARVEL STUDIOS
        </div>

        {/* Geek Room × the event's partner, top right of the main panel. */}
        <div
          style={{
            position: "absolute",
            top: 58,
            right: STUB + 40,
            display: "flex",
            alignItems: "center",
            gap: 12,
          }}
        >
          <svg width="42" height="29" viewBox="32 54 408 280" fill="none">
            <g stroke="#04aeb7" strokeWidth="20" strokeLinecap="round" strokeLinejoin="round">
              <path d="M169 74 L52 192 L170 310 L170 255" />
              <path d="M303 74 L420 176 L303 277 L340 311" />
            </g>
            <path d={SLASH_PATH} fill="#ef5a1f" />
            <circle cx="158.5" cy="185" r="27.5" fill="#fefefe" />
            <circle cx="310.5" cy="185" r="27.5" fill="#fefefe" />
          </svg>
          <div style={{ display: "flex", fontSize: 17, letterSpacing: 2, color: "#eef3ef" }}>
            GEEK ROOM
          </div>
          <div style={{ display: "flex", fontSize: 20, color: a, margin: "0 4px" }}>×</div>
          <PartnerLogo slug={slug} icit={`data:image/png;base64,${icit.toString("base64")}`} />
        </div>

        {/* Tear-off stub. */}
        <div
          style={{
            position: "absolute",
            top: 26,
            bottom: 26,
            right: 26,
            width: STUB - 26,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderLeft: `3px dashed ${a}`,
            backgroundColor: "rgba(2,4,3,0.72)",
            borderTopRightRadius: 16,
            borderBottomRightRadius: 16,
          }}
        >
          <div
            style={{
              display: "flex",
              transform: "rotate(90deg)",
              whiteSpace: "nowrap",
              fontSize: 18,
              letterSpacing: 6,
              color: a,
            }}
          >
            {`ADMIT ONE · ${number}`}
          </div>
        </div>

        <div
          style={{
            position: "absolute",
            top: 64,
            left: 70,
            bottom: 60,
            width: 720,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div
              style={{
                display: "flex",
                fontSize: 32,
                letterSpacing: 9,
                color: a,
                textShadow: `0 0 24px ${a}`,
              }}
            >
              DOOMSDAY PASS
            </div>
            <div style={{ display: "flex", fontSize: 15, letterSpacing: 5, color: IRON }}>
              LIMITED EDITION · VALID UNTIL 25.12.2026
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", fontSize: 18, letterSpacing: 7, color: IRON }}>
              ISSUED TO
            </div>
            <div
              style={{
                display: "flex",
                fontSize: name.length > 18 ? 56 : 76,
                lineHeight: 1.02,
                textShadow: "0 4px 24px rgba(0,0,0,0.9)",
              }}
            >
              {name}
            </div>
            <div style={{ display: "flex", fontSize: 30, color: a, marginTop: 4 }}>{event}</div>
            <div
              style={{ display: "flex", fontSize: 17, letterSpacing: 4, color: IRON, marginTop: 6 }}
            >
              {theme.line.toUpperCase()}
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "flex-end", gap: 32, color: IRON }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <div style={{ display: "flex", fontSize: 14, letterSpacing: 5 }}>PASS NO.</div>
              <div style={{ display: "flex", fontSize: 28, letterSpacing: 4, color: "#eef3ef" }}>
                {number}
              </div>
            </div>
            <div
              style={{
                display: "flex",
                fontSize: 14,
                letterSpacing: 3,
                paddingBottom: 6,
                whiteSpace: "nowrap",
              }}
            >
              GENERATED BY SPACES BY GEEK ROOM
            </div>
          </div>
        </div>
      </div>
    ),
    {
      width: W,
      height: H,
      fonts: [{ name: "Cinzel", data: cinzel, weight: 900, style: "normal" }],
    },
  );
  image.headers.set("Cache-Control", "private, no-store");
  if (download)
    image.headers.set(
      "Content-Disposition",
      `attachment; filename="${doomsdayPassFilename(data.hackathon.title, session.user.name)}"`,
    );
  return image;
}
