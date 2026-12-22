import { ArrowRight, Lock } from "lucide-react";

import { ButtonLink } from "@/components/ui/button";
import { JOB_CATEGORIES, type JobSummary } from "@/lib/api/jobs";

/** The board for signed-out visitors: what's there, and a way in. */
export function JobsTeaser({ summary }: { summary: JobSummary | null }) {
  const total = summary?.total ?? 0;
  return (
    <div className="relative mt-12">
      {/* Placeholder tiles, blurred: the real roles are for signed-in builders. */}
      <ul
        aria-hidden="true"
        className="pointer-events-none grid grid-cols-1 gap-5 opacity-70 blur-[6px] select-none sm:grid-cols-2 lg:grid-cols-3"
      >
        {Array.from({ length: 6 }, (_, i) => (
          <li key={i} className="surface h-52 rounded-[24px] p-5">
            <div className="flex items-center gap-3">
              <span className="bg-orange-soft size-10 rounded-xl" />
              <span className="bg-ink-4 h-3 w-28 rounded-full" />
            </div>
            <span className="bg-ink-4 mt-5 block h-4 w-3/4 rounded-full" />
            <span className="bg-ink-4 mt-3 block h-3 w-1/2 rounded-full" />
            <span className="bg-paper mt-10 ml-auto block h-8 w-20 rounded-full" />
          </li>
        ))}
      </ul>
      <div className="absolute inset-0 flex items-center justify-center px-4">
        <div className="glass-strong max-w-lg rounded-[28px] p-8 text-center">
          <span className="bg-orange-soft text-orange mx-auto grid size-12 place-items-center rounded-2xl">
            <Lock className="size-6" strokeWidth={1.8} aria-hidden="true" />
          </span>
          <p className="text-paper mt-5 text-2xl font-semibold tracking-[-0.03em]">
            {total
              ? `${total} roles from ${summary?.companies ?? 0} top companies`
              : "Hand-picked roles, free for builders"}
          </p>
          <p className="text-muted mt-2 text-[15px] leading-relaxed">
            Sign in with your free Spaces account to see every role, filter by experience and apply
            on the company&apos;s own site.
          </p>
          {total ? (
            <ul className="mt-5 flex flex-wrap justify-center gap-2">
              {JOB_CATEGORIES.filter((c) => summary?.counts.category[c.value]).map((c) => (
                <li key={c.value} className="bg-ink-3/80 text-muted rounded-full px-3 py-1 text-xs">
                  {c.label} · {summary?.counts.category[c.value]}
                </li>
              ))}
            </ul>
          ) : null}
          <ButtonLink href="/auth?redirect=%2Fjobs" variant="accent" className="mt-6">
            Sign in to see the jobs <ArrowRight className="size-4" />
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
