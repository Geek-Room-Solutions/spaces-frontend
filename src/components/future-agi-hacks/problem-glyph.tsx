import type { CSSProperties } from "react";

const v = (name: string, value: string | number) => ({ [name]: value }) as CSSProperties;

/**
 * A small animated glyph for each problem statement, by position: a support chat that checks
 * out, a voice waveform, a scanning shield, and an agent graph with packets moving along it.
 */
export function ProblemGlyph({ index }: { index: number }) {
  const kind = index % 4;
  return (
    <svg viewBox="0 0 64 64" className="size-14 shrink-0" aria-hidden="true">
      <rect x="1" y="1" width="62" height="62" rx="16" fill="#141416" stroke="#27272a" />
      {kind === 0 ? (
        <g>
          <path
            d="M14 18 H50 a4 4 0 0 1 4 4 V38 a4 4 0 0 1 -4 4 H28 L19 49 V42 H14 a4 4 0 0 1 -4 -4 V22 a4 4 0 0 1 4 -4 Z"
            fill="none"
            stroke="#a78bfa"
            strokeWidth="2"
          />
          {[24, 32, 40].map((x, i) => (
            <circle
              key={x}
              cx={x}
              cy="30"
              r="2.6"
              fill="#c4b5fd"
              className="lp-dot"
              style={v("--d", `${i * 0.18}s`)}
            />
          ))}
          <path
            d="M44 44 L48 48 L56 38"
            fill="none"
            stroke="#22c55e"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength={100}
            className="lp-check"
          />
        </g>
      ) : kind === 1 ? (
        <g>
          {[16, 23, 30, 37, 44, 51].map((x, i) => (
            <rect
              key={x}
              x={x - 2}
              y="18"
              width="4"
              height="28"
              rx="2"
              fill={i % 2 ? "#818cf8" : "#a78bfa"}
              className="lp-wave"
              style={v("--d", `${i * 0.12}s`)}
            />
          ))}
        </g>
      ) : kind === 2 ? (
        <g>
          <path
            d="M32 10 L50 17 V31 C50 43 42 50 32 54 C22 50 14 43 14 31 V17 Z"
            fill="#1b1430"
            stroke="#a78bfa"
            strokeWidth="2"
          />
          <rect x="26" y="30" width="12" height="10" rx="2" fill="#c4b5fd" />
          <path d="M28 30 V27 a4 4 0 0 1 8 0 V30" fill="none" stroke="#c4b5fd" strokeWidth="2" />
          <rect x="14" y="20" width="36" height="2" fill="#22c55e" className="lp-scan" />
        </g>
      ) : (
        <g>
          <path d="M16 44 L32 18 L48 44 Z" fill="none" stroke="#3f3f46" strokeWidth="2" />
          {[
            [16, 44],
            [32, 18],
            [48, 44],
          ].map(([x, y]) => (
            <circle
              key={`${x}-${y}`}
              cx={x}
              cy={y}
              r="5"
              fill="#141416"
              stroke="#a78bfa"
              strokeWidth="2"
            />
          ))}
          <circle r="2.6" fill="#22c55e">
            <animateMotion dur="2.4s" repeatCount="indefinite" path="M16 44 L32 18 L48 44 Z" />
          </circle>
          <circle r="2.2" fill="#c4b5fd">
            <animateMotion
              dur="2.4s"
              begin="1.2s"
              repeatCount="indefinite"
              path="M16 44 L32 18 L48 44 Z"
            />
          </circle>
        </g>
      )}
    </svg>
  );
}
