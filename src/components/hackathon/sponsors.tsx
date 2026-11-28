import { ArrowUpRight } from "lucide-react";
import Image from "next/image";

import { safeHref } from "@/lib/safe-href";
import { cn } from "@/lib/utils";
import type { ProgramSponsor } from "@/types/program";

import { groupByTier } from "./sponsor-tiers";

/**
 * Sponsors by tier: the lead tier gets full cards, later tiers a compact logo grid. Logos are
 * uploaded in their own colours (often dark on transparent), so each sits on a white plate in
 * both themes rather than being recoloured.
 */
export function Sponsors({ sponsors }: { sponsors: ProgramSponsor[] }) {
  const tiers = groupByTier(sponsors);
  return (
    <div className="space-y-8">
      {tiers.map(({ tier, sponsors: list }, t) => {
        const lead = t === 0;
        return (
          <section key={tier} aria-label={tier}>
            {tiers.length > 1 ? (
              <h3 className="text-subtle mb-3 flex items-center gap-3 text-[12.5px] font-semibold">
                {tier}
                <span aria-hidden="true" className="bg-line h-px flex-1" />
              </h3>
            ) : null}
            <ul
              className={cn(
                "grid gap-3",
                lead ? "sm:grid-cols-2" : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4",
              )}
            >
              {list.map((s) => (
                <li key={s.name}>
                  <SponsorTile sponsor={s} compact={!lead} />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function SponsorTile({ sponsor: s, compact }: { sponsor: ProgramSponsor; compact: boolean }) {
  const href = safeHref(s.url);
  const body = (
    <>
      <span
        className={cn(
          "border-line grid place-items-center rounded-2xl border bg-white",
          compact ? "h-16 px-4" : "h-24 px-6",
        )}
      >
        <Image
          src={s.logo}
          alt={s.name}
          width={160}
          height={56}
          className={cn("w-auto max-w-[75%] object-contain", compact ? "h-7" : "h-10")}
        />
      </span>
      <span className={cn("flex items-start justify-between gap-2", compact ? "mt-3" : "mt-5")}>
        <span className="min-w-0">
          {compact ? null : (
            <span className="text-orange block text-[12px] font-semibold">{s.tier}</span>
          )}
          <span
            className={cn(
              "text-paper block font-semibold tracking-tight",
              compact ? "truncate text-sm" : "mt-0.5",
            )}
          >
            {s.name}
          </span>
        </span>
        {href ? (
          <ArrowUpRight className="text-subtle group-hover:text-paper size-4 shrink-0 transition-[color,transform] duration-300 group-hover:rotate-45" />
        ) : null}
      </span>
      {s.description ? (
        <span
          className={cn(
            "text-muted block leading-relaxed",
            compact ? "mt-1 line-clamp-2 text-[12.5px]" : "mt-1.5 text-sm",
          )}
        >
          {s.description}
        </span>
      ) : null}
    </>
  );
  const cls = cn(
    "group bg-ink-3/60 flex h-full flex-col rounded-[24px]",
    compact ? "p-3" : "p-4 sm:p-5",
  );
  return href ? (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(cls, "hover:bg-ink-3 transition-colors")}
    >
      {body}
    </a>
  ) : (
    <div className={cls}>{body}</div>
  );
}
