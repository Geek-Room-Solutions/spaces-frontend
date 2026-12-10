import type { CSSProperties } from "react";

const Y = "#ffd400";
const K = "#0e0e0e";
const PINK = "#ff2e93";
const SUN = "#ff5a1f";

function Bird({ x, y, s = 1, drift = 14 }: { x: number; y: number; s?: number; drift?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path
        className="bh-bird"
        style={{ ["--bh-drift" as string]: `${drift}s` } as CSSProperties}
        d="M0 6 Q6 -1 12 6 Q18 -1 24 6"
        fill="none"
        stroke={Y}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </g>
  );
}

function Dome({ cx, base, w, h }: { cx: number; base: number; w: number; h: number }) {
  // Onion dome with a finial, like the Gateway's turrets.
  const l = cx - w / 2;
  const r = cx + w / 2;
  return (
    <g fill={Y}>
      <path
        d={`M${l} ${base} C${l} ${base - h * 0.55} ${cx - w * 0.18} ${base - h * 0.7} ${cx} ${base - h} C${cx + w * 0.18} ${base - h * 0.7} ${r} ${base - h * 0.55} ${r} ${base} Z`}
      />
      <rect x={cx - 1.5} y={base - h - 16} width="3" height="16" />
    </g>
  );
}

/**
 * The Gateway of India at sunrise, drawn as a flat poster: the sun climbs behind the arch,
 * birds drift, a kite sways, ferries bob across the harbour and a terminal cursor blinks in
 * the arch, "the gateway to code". CSS-animated SVG; still under reduced motion.
 */
export function GatewayScene() {
  return (
    <svg
      viewBox="0 0 800 560"
      role="img"
      aria-label="The Gateway of India at sunrise, with ferries on the harbour and a kite in the sky"
      className="block w-full overflow-visible"
    >
      <defs>
        <clipPath id="bh-sky">
          <rect x="0" y="0" width="800" height="432" />
        </clipPath>
        <pattern id="bh-jali" width="9" height="9" patternUnits="userSpaceOnUse">
          <rect width="9" height="9" fill={Y} />
          <path d="M0 0H9V9" fill="none" stroke={K} strokeWidth="2.2" />
        </pattern>
      </defs>

      {/* Sun and slow rays, clipped at the waterline so it rises from the sea. */}
      <g clipPath="url(#bh-sky)">
        <g className="bh-rays" opacity="0.18">
          {Array.from({ length: 24 }, (_, i) => (
            <rect
              key={i}
              x="398"
              y="20"
              width="4"
              height="120"
              fill={SUN}
              transform={`rotate(${i * 15} 400 250)`}
            />
          ))}
        </g>
        <circle className="bh-sun" cx="400" cy="262" r="168" fill={SUN} />
      </g>

      <Bird x={232} y={70} s={1.2} drift={16} />
      <Bird x={300} y={40} s={1} drift={12} />
      <Bird x={360} y={86} s={0.9} drift={18} />

      {/* Kite. */}
      <g transform="translate(690 70)">
        <g className="bh-kite">
          <path d="M0 0 L34 40 L0 86 L-34 40 Z" fill={PINK} />
          <path d="M0 0 V86 M-34 40 H34" stroke={K} strokeWidth="2" opacity="0.35" />
          <path d="M0 86 L-8 100 H8 Z" fill={PINK} />
          <path
            d="M0 100 C 14 130, -14 150, 4 186"
            fill="none"
            stroke={Y}
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
      </g>

      {/* The Gateway. */}
      <g>
        <Dome cx={258} base={150} w={64} h={58} />
        <Dome cx={542} base={150} w={64} h={58} />
        <Dome cx={330} base={176} w={40} h={36} />
        <Dome cx={470} base={176} w={40} h={36} />
        <rect x="226" y="148" width="64" height="100" fill={Y} />
        <rect x="510" y="148" width="64" height="100" fill={Y} />
        <rect x="244" y="176" width="7" height="34" fill={K} />
        <rect x="257" y="176" width="7" height="34" fill={K} />
        <rect x="536" y="176" width="7" height="34" fill={K} />
        <rect x="549" y="176" width="7" height="34" fill={K} />
        <rect x="290" y="174" width="220" height="74" fill={Y} />

        {/* Sign board. */}
        <rect x="306" y="188" width="188" height="36" fill={K} />
        <text
          x="400"
          y="211.5"
          textAnchor="middle"
          fill={Y}
          style={{
            font: "700 13px var(--font-bh-mono), ui-monospace, monospace",
            letterSpacing: "0.12em",
          }}
        >
          {"</> GATEWAY TO CODE"}
        </text>

        <rect x="170" y="246" width="460" height="22" fill={Y} />
        {Array.from({ length: 12 }, (_, i) => (
          <rect key={i} x={306 + i * 16} y="278" width="9" height="12" fill={K} />
        ))}
        <rect x="186" y="268" width="428" height="164" fill={Y} />

        {/* Jali windows. */}
        <path
          d="M206 360 V318 Q240 284 274 318 V360 Z"
          fill="url(#bh-jali)"
          stroke={K}
          strokeWidth="2"
        />
        <path
          d="M526 360 V318 Q560 284 594 318 V360 Z"
          fill="url(#bh-jali)"
          stroke={K}
          strokeWidth="2"
        />

        {/* Arches. */}
        <path d="M322 432 V340 Q400 268 478 340 V432 Z" fill={K} />
        <path d="M214 432 V398 Q240 370 266 398 V432 Z" fill={K} />
        <path d="M534 432 V398 Q560 370 586 398 V432 Z" fill={K} />

        {/* Terminal in the arch. */}
        <text
          x="372"
          y="404"
          fill={Y}
          style={{ font: "700 34px var(--font-bh-mono), ui-monospace, monospace" }}
        >
          {">"}
        </text>
        <rect className="bh-caret" x="398" y="398" width="24" height="6" fill={Y} />
      </g>

      {/* Promenade. */}
      <rect x="120" y="432" width="560" height="5" fill={Y} />
      <path d="M150 446 H 330 M470 446 H 650" stroke={Y} strokeWidth="2" />
      <circle cx="150" cy="446" r="5" fill={Y} />
      <circle cx="650" cy="446" r="5" fill={Y} />

      {/* Harbour waves. */}
      <g clipPath="url(#bh-sea)">
        <g className="bh-waves">
          <path
            d={`M-80 462 ${Array.from({ length: 13 }, () => "q20 -9 40 0 t40 0").join(" ")}`}
            fill="none"
            stroke={Y}
            strokeWidth="2"
            opacity="0.9"
          />
          <path
            d={`M-60 500 ${Array.from({ length: 13 }, () => "q20 -7 40 0 t40 0").join(" ")}`}
            fill="none"
            stroke={Y}
            strokeWidth="1.5"
            opacity="0.35"
          />
        </g>
      </g>
      <clipPath id="bh-sea">
        <rect x="60" y="440" width="680" height="120" />
      </clipPath>

      {/* Elephanta Express. */}
      <g className="bh-sail" style={{ ["--bh-sail" as string]: "38s" } as CSSProperties}>
        <g transform="translate(150 470)">
          <g className="bh-boat">
            <rect x="44" y="-30" width="2.5" height="34" fill={Y} />
            <path d="M46.5 -30 L68 -24 L46.5 -18 Z" fill={PINK} />
            <rect x="22" y="2" width="96" height="24" fill="none" stroke={Y} strokeWidth="3" />
            {[0, 1, 2, 3].map((i) => (
              <rect key={i} x={32 + i * 21} y="9" width="12" height="9" fill={Y} />
            ))}
            <path d="M0 26 H140 L126 46 H16 Z" fill={Y} />
            <text
              x="70"
              y="40"
              textAnchor="middle"
              fill={K}
              style={{
                font: "700 8.5px var(--font-bh-mono), ui-monospace, monospace",
                letterSpacing: "0.08em",
              }}
            >
              ELEPHANTA EXPRESS
            </text>
          </g>
        </g>
      </g>
      <g
        className="bh-sail"
        style={{ ["--bh-sail" as string]: "52s", animationDirection: "reverse" } as CSSProperties}
      >
        <g transform="translate(560 492)">
          <g className="bh-boat" style={{ ["--bh-delay" as string]: "1.2s" } as CSSProperties}>
            <rect x="30" y="-24" width="2.5" height="26" fill={Y} />
            <path d="M32.5 -24 L50 -19 L32.5 -14 Z" fill={PINK} />
            <rect x="14" y="2" width="44" height="14" fill="none" stroke={Y} strokeWidth="2.5" />
            <path d="M0 16 H72 L62 30 H10 Z" fill={Y} />
          </g>
        </g>
      </g>
    </svg>
  );
}
