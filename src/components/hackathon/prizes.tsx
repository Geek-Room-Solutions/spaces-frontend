import { Award, Briefcase, Coins, Gift, Sparkles, Trophy, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import type { ProgramPrize } from "@/types/program";

const ICONS: Record<ProgramPrize["icon"], LucideIcon> = {
  cash: Trophy,
  credits: Coins,
  certificate: Award,
  swag: Gift,
  job: Briefcase,
  other: Sparkles,
};

/**
 * The prize pool as a headline, then prize tiles; the first (usually the top prize) gets the
 * warm accent treatment.
 */
export function Prizes({ prizes, pool }: { prizes: ProgramPrize[]; pool?: string }) {
  return (
    <div className="space-y-3">
      {pool ? (
        <div className="relative overflow-hidden rounded-[24px] bg-[#0b0b0c] p-6 text-white sm:p-8">
          <div
            aria-hidden="true"
            className="absolute -top-24 -right-10 size-72 rounded-full bg-[radial-gradient(closest-side,rgb(255_90_31/0.45),transparent)]"
          />
          <p className="relative text-[13px] font-medium text-white/65">Total prize pool</p>
          <p className="relative mt-1 text-[clamp(2.25rem,6vw,3.5rem)] leading-none font-semibold tracking-[-0.05em]">
            {pool}
          </p>
          <p className="relative mt-3 text-sm text-white/65">
            Across {prizes.length} {prizes.length === 1 ? "award" : "awards"}
          </p>
        </div>
      ) : null}

      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {prizes.map((prize, i) => {
          const Icon = ICONS[prize.icon];
          const top = i === 0;
          return (
            <li
              key={`${prize.title}-${i}`}
              className={cn(
                "flex flex-col rounded-[24px] p-6",
                top
                  ? "bg-[linear-gradient(140deg,var(--gr-orange),#ff9d5c)] text-white"
                  : "bg-ink-3/60 text-paper",
              )}
            >
              <span
                className={cn(
                  "grid size-11 place-items-center rounded-2xl",
                  top ? "bg-white/20" : "bg-ink-2 text-orange",
                )}
              >
                <Icon className="size-5" />
              </span>
              <p className="mt-6 text-[1.75rem] leading-tight font-semibold tracking-[-0.035em] break-words">
                {prize.value}
              </p>
              <h3 className="mt-1 text-[15px] font-semibold">{prize.title}</h3>
              <p
                className={cn(
                  "mt-2 flex-1 text-sm leading-relaxed",
                  top ? "text-white/85" : "text-muted",
                )}
              >
                {prize.description}
              </p>
              {prize.winners || prize.sponsor ? (
                <p className={cn("mt-4 text-[12.5px]", top ? "text-white/75" : "text-subtle")}>
                  {[prize.winners, prize.sponsor && `by ${prize.sponsor}`]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
