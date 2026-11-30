import { ArrowUpRight } from "lucide-react";
import Image from "next/image";

import { safeHref } from "@/lib/safe-href";
import { cn } from "@/lib/utils";
import type { ProgramSponsor } from "@/types/program";

import { SponsorDescription } from "./sponsor-description";
import { groupByTier } from "./sponsor-tiers";

/**
 * Sponsors by tier as short cards: logo, name (both open the sponsor's site), tier and an
 * expandable description. Logos keep their own colours on a white plate in both themes.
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
                "grid gap-4",
                lead ? "sm:grid-cols-2 xl:grid-cols-3" : "grid-cols-2 sm:grid-cols-3",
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
  // Logo and name open the sponsor's site; the description can expand without leaving.
  const head = (
    <>
      <span
        className={cn(
          "relative block w-full overflow-hidden rounded-xl bg-white",
          compact ? "h-16" : "h-20",
        )}
      >
        <Image
          src={s.logo}
          alt={s.name}
          fill
          sizes={compact ? "200px" : "280px"}
          className="object-contain px-4 py-2"
        />
      </span>
      <span
        className={cn(
          "text-paper mt-4 flex items-center justify-center gap-1.5 text-center font-semibold tracking-tight",
          compact ? "text-[15px]" : "text-lg",
        )}
      >
        <span className="min-w-0 truncate">{s.name}</span>
        {href ? (
          <ArrowUpRight className="text-subtle group-hover:text-orange size-4 shrink-0 transition-[color,transform] duration-300 group-hover:rotate-45" />
        ) : null}
      </span>
    </>
  );
  return (
    <div className="border-line bg-ink-2 hover:border-line-strong flex h-full flex-col items-center rounded-[22px] border p-4 text-center shadow-[var(--card-shadow)] transition-colors sm:p-5">
      {href ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="group flex w-full flex-col items-center"
        >
          {head}
        </a>
      ) : (
        <div className="flex w-full flex-col items-center">{head}</div>
      )}
      <span className="bg-paper text-ink mt-2.5 rounded-full px-3 py-1 text-[12px] font-semibold">
        {s.tier}
      </span>
      {s.description ? <SponsorDescription text={s.description} /> : null}
    </div>
  );
}
