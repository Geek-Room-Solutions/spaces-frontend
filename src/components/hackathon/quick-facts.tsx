import type { ReactNode } from "react";
import { LocalTime } from "@/components/ui/local-time";
import { getProgramStatus, getRegistrationTarget, registrationClosesAt } from "@/lib/programs";
import type { Program } from "@/types/program";

import { happeningLabel } from "./sidebar";

/** The answers most people scroll to the FAQs for, as tiles above the questions. */
export function QuickFacts({ program }: { program: Program }) {
  const status = getProgramStatus(program);
  const target = getRegistrationTarget(program);
  const facts = (
    [
      {
        q: "Team size",
        a: program.teamSize
          ? program.teamSize.min === program.teamSize.max
            ? `${program.teamSize.max}`
            : `${program.teamSize.min} – ${program.teamSize.max}`
          : "Solo",
      },
      // Only on-platform registration is known to be free; external sites set their own terms.
      target.kind === "external" ? null : { q: "Registration costs?", a: "Nothing, it's free" },
      { q: "Where?", a: happeningLabel(program) },
      status !== "ended" && target.kind !== "closed"
        ? { q: "Apply by", a: <LocalTime iso={registrationClosesAt(program).toISOString()} /> }
        : null,
    ] as ({ q: string; a: ReactNode } | null)[]
  ).filter((f): f is { q: string; a: ReactNode } => f !== null);

  return (
    <dl className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
      {facts.map((f) => (
        <div key={f.q} className="bg-ink-3/50 rounded-[20px] p-4">
          <dt className="text-subtle text-[12px] font-medium">{f.q}</dt>
          <dd className="text-paper mt-1 text-[15px] leading-snug font-semibold tracking-tight break-words">
            {f.a}
          </dd>
        </div>
      ))}
    </dl>
  );
}
