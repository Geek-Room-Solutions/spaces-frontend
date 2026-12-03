import { ClipboardCheck, Medal, PenLine, Rocket, UsersRound, type LucideIcon } from "lucide-react";

import { formatStamp, toEndDate } from "@/lib/dates";
import { getRegistrationTarget, registrationClosesAt } from "@/lib/programs";
import type { Program } from "@/types/program";

type Step = { title: string; body: string; Icon: LucideIcon };

/** The participant journey for this event, built only from what the organizer configured. */
export function joinSteps(program: Program): Step[] {
  const target = getRegistrationTarget(program);
  const deadline = formatStamp(registrationClosesAt(program).toISOString());
  const submitPhase = program.schedule?.find((s) => s.acceptsSubmissions);

  const steps: (Step | null)[] = [
    target.kind === "external"
      ? {
          title: "Register",
          body: `Registration runs on the organizer's site. Sign up there before ${deadline}.`,
          Icon: PenLine,
        }
      : program.entryMode === "form"
        ? {
            title: "Submit the form",
            body: `Sign in to Geek Space and submit the entry form before ${deadline}. Each account submits once, so check your answers first.`,
            Icon: PenLine,
          }
        : {
            title: "Register",
            body: `Sign in to Geek Space and fill in the short form before ${deadline}.`,
            Icon: PenLine,
          },
    program.requireApproval && program.entryMode !== "form"
      ? {
          title: "Get approved",
          body: "The organizers review every application. You'll get an email and see the decision on your dashboard.",
          Icon: ClipboardCheck,
        }
      : null,
    program.teamSize && target.kind !== "external" && program.entryMode !== "form"
      ? {
          title: "Form your team",
          body:
            program.teamSize.min === program.teamSize.max
              ? `Teams of ${program.teamSize.max}. Create a team from your dashboard and share its invite code.`
              : `Teams of ${program.teamSize.min}–${program.teamSize.max}. Create a team from your dashboard and share its invite code.`,
          Icon: UsersRound,
        }
      : null,
    submitPhase
      ? {
          title: "Build & submit",
          body: `Ship your project and submit it during “${submitPhase.title}”, before ${formatStamp(
            toEndDate(submitPhase.end).toISOString(),
          )}.`,
          Icon: Rocket,
        }
      : {
          title: "Show up & build",
          body: "Join the sessions in the schedule and make the most of the mentors and community.",
          Icon: Rocket,
        },
    {
      title: "Results",
      body: program.prizes?.length
        ? "Winners are announced on this page, and prizes go to the top teams."
        : "Outcomes are shared on this page and on your dashboard.",
      Icon: Medal,
    },
  ];
  return steps.filter((s): s is Step => s !== null);
}

/** Numbered steps from sign-up to results. */
export function HowToJoin({ program }: { program: Program }) {
  const steps = joinSteps(program);
  return (
    <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {steps.map(({ title, body, Icon }, i) => (
        <li key={title} className="bg-ink-3/50 relative flex gap-4 rounded-[20px] p-5">
          <span className="bg-ink-2 text-orange grid size-10 shrink-0 place-items-center rounded-2xl">
            <Icon className="size-[18px]" />
          </span>
          <div className="min-w-0">
            <p className="text-subtle text-[12px] font-semibold tabular-nums">Step {i + 1}</p>
            <p className="text-paper mt-0.5 font-semibold tracking-tight">{title}</p>
            <p className="text-muted mt-1 text-sm leading-relaxed">{body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
