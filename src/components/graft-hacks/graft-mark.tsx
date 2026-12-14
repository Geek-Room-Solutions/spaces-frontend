import { useId } from "react";

import { cn } from "@/lib/utils";

/** Graftcode's mark (from graftcode.com), in its pink → magenta gradient or one colour. */
export function GraftMark({ className, mono }: { className?: string; mono?: boolean }) {
  const id = useId();
  const fill = mono ? "currentColor" : `url(#${id})`;
  return (
    <svg viewBox="0 0 32 32" className={cn("size-6", className)} aria-hidden="true" fill="none">
      {mono ? null : (
        <defs>
          <linearGradient
            id={id}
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
      )}
      <path
        d="M2.12992 14.9388C0.82939 15.5891 0.0078125 16.9189 0.0078125 18.3734V25.6001L29.8758 10.6612C31.1763 10.0106 31.9979 8.68117 31.9979 7.22671V0L2.12992 14.9388Z"
        fill={fill}
      />
      <path
        d="M22.4029 22.6336C22.4029 24.2718 21.0753 25.6003 19.4371 25.6003H12.8058L0 32.0002H29.0265C30.6638 32.0002 31.991 30.6731 31.9923 29.0353L32.0005 15.9998L24.0429 19.9798C23.038 20.4824 22.4033 21.5096 22.4033 22.6331L22.4029 22.6336Z"
        fill={fill}
      />
    </svg>
  );
}

/** Mark + "graftcode" wordmark. */
export function GraftLogo({ className, mono }: { className?: string; mono?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <GraftMark mono={mono} className="size-[1.1em]" />
      <span className="font-semibold tracking-[-0.03em]">graftcode</span>
    </span>
  );
}
