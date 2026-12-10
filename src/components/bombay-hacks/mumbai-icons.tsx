const Y = "#ffd400";
const K = "#0e0e0e";
const P = "#ff2e93";
const O = "#ff5a1f";

/** Flat poster glyphs for the "Aamchi Mumbai" cards, keyed like `traditions`. */
export function MumbaiIcon({ name, className }: { name: string; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      {name === "local" ? (
        <g>
          <rect x="12" y="8" width="40" height="44" rx="8" fill={Y} />
          <rect x="17" y="15" width="30" height="16" rx="2" fill={K} />
          <rect x="17" y="35" width="30" height="4" fill={P} />
          <circle cx="21" cy="45" r="3" fill={K} />
          <circle cx="43" cy="45" r="3" fill={K} />
          <path d="M20 52 L14 60 M44 52 L50 60" stroke={Y} strokeWidth="3" strokeLinecap="round" />
          <path d="M8 60 H56" stroke={Y} strokeWidth="2" />
        </g>
      ) : name === "dabba" ? (
        <g>
          <path d="M24 10 Q32 2 40 10" fill="none" stroke={Y} strokeWidth="3" />
          <rect x="16" y="12" width="32" height="4" rx="2" fill={Y} />
          {[18, 31, 44].map((y, i) => (
            <rect key={y} x="14" y={y} width="36" height="11" rx="3" fill={i === 1 ? P : Y} />
          ))}
          <path d="M20 18 V55 M44 18 V55" stroke={K} strokeWidth="1.5" opacity="0.4" />
        </g>
      ) : name === "vadapav" ? (
        <g>
          <path d="M6 30 Q26 10 46 30 Z" fill={Y} />
          <rect x="6" y="31" width="40" height="7" rx="3" fill={O} />
          <path d="M6 40 H46 Q44 50 26 50 Q8 50 6 40 Z" fill={Y} />
          <path d="M50 26 H62 L59 56 H53 Z" fill="none" stroke={Y} strokeWidth="2.5" />
          <path d="M51.5 38 H60.5 L59 55 H53 Z" fill={O} />
          <path
            d="M54 22 q2 -4 0 -8 M58 22 q2 -4 0 -8"
            stroke={Y}
            strokeWidth="1.8"
            fill="none"
            strokeLinecap="round"
          />
        </g>
      ) : name === "ganesh" ? (
        <g>
          <path
            d="M32 6 C 40 18, 52 30, 50 44 C 48 56, 16 56, 14 44 C 12 30, 24 18, 32 6 Z"
            fill={Y}
          />
          <path
            d="M32 10 V52 M24 20 Q 22 38 26 52 M40 20 Q 42 38 38 52"
            stroke={K}
            strokeWidth="1.8"
            fill="none"
            opacity="0.45"
          />
          <ellipse cx="32" cy="58" rx="22" ry="3" fill={P} />
        </g>
      ) : name === "marine" ? (
        <g>
          {Array.from({ length: 9 }, (_, i) => {
            const a = Math.PI * (0.1 + (i / 8) * 0.8);
            return (
              <circle
                key={i}
                cx={32 - 26 * Math.cos(a)}
                cy={40 - 26 * Math.sin(a)}
                r="3.2"
                fill={i % 3 === 1 ? P : Y}
              />
            );
          })}
          <path d="M4 48 q7 -5 14 0 t14 0 t14 0 t14 0" fill="none" stroke={Y} strokeWidth="2.5" />
          <path
            d="M4 56 q7 -5 14 0 t14 0 t14 0 t14 0"
            fill="none"
            stroke={Y}
            strokeWidth="1.8"
            opacity="0.5"
          />
        </g>
      ) : (
        <g>
          <path d="M8 22 L54 10 L56 18 L10 30 Z" fill={P} />
          <path d="M16 20 L22 26 M28 17 L34 23 M40 14 L46 20" stroke={K} strokeWidth="3" />
          <rect x="10" y="30" width="46" height="26" rx="2" fill={Y} />
          <path
            d="M33 37 l2.6 5.3 5.8 .8 -4.2 4.1 1 5.8 -5.2 -2.7 -5.2 2.7 1 -5.8 -4.2 -4.1 5.8 -.8 Z"
            fill={K}
          />
        </g>
      )}
    </svg>
  );
}
