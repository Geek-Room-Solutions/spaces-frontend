import type { ReactNode } from "react";
import {
  CalendarDays,
  CheckCircle2,
  Globe2,
  MapPin,
  MessagesSquare,
  Ticket,
  Users,
  type LucideIcon,
} from "lucide-react";

import { LocalTime } from "@/components/ui/local-time";
import { WithdrawButton } from "@/components/dashboard/registration-actions";
import { LiveCountdown } from "@/components/hackathon/live-countdown";
import { ButtonLink } from "@/components/ui/button";
import type { DashboardHackathon, ReadyDashboard, ReviewStatus } from "@/lib/api/registrations";
import { formatLongRange } from "@/lib/dates";
import { placeLabel } from "@/lib/location";
import { passCode } from "@/lib/pass";
import { cn } from "@/lib/utils";

type Fact = { label: string; value: ReactNode; Icon: LucideIcon; mono?: boolean };

const DOT: Record<ReviewStatus, string> = {
  approved: "bg-success",
  pending: "bg-teal animate-pulse",
  waitlisted: "bg-teal",
  rejected: "bg-subtle",
};

/** Where the program happens, phrased for a participant. */
function happening(h: DashboardHackathon) {
  if (h.mode === "online") return h.onlinePlatform ? `Online · ${h.onlinePlatform}` : "Online";
  const place = placeLabel({
    mode: h.mode,
    city: h.city,
    venue: h.venue,
    cityName: h.cityName ?? undefined,
    region: h.region ?? undefined,
    country: h.country ?? undefined,
  });
  const at = h.venue && h.venue !== "Online" ? `${h.venue}, ${place}` : place;
  return h.mode === "hybrid" ? `Hybrid · ${at}` : at;
}

/**
 * The participant's side card, the program page's key-facts card for someone already in:
 * review status, a countdown to the next phase, the key facts, the entry pass and the
 * community link. Sticky beside the tabs on desktop.
 */
export function StatusCard({
  data,
  review,
  now,
}: {
  data: ReadyDashboard;
  review: { label: string; text: string };
  now: Date;
}) {
  const { hackathon: h, registration: reg } = data;
  const approved = reg.review === "approved";
  const ended = h.endDate < now;
  const nextPhase = data.phases.find((p) => p.endsAt > now);
  const upcoming = nextPhase ? nextPhase.startsAt > now : false;

  const facts = (
    [
      {
        label: "Runs from",
        value: h.dateLabel ?? formatLongRange(h.startDate.toISOString(), h.endDate.toISOString()),
        Icon: CalendarDays,
      },
      { label: "Happening", value: happening(h), Icon: h.mode === "online" ? Globe2 : MapPin },
      {
        label: "Team",
        value:
          h.participation === "individual"
            ? "Individual"
            : reg.team
              ? `${reg.team.name} · ${reg.team.members.length}/${h.teamMax}`
              : "No team yet",
        Icon: Users,
      },
      h.mode !== "online" && approved && !ended
        ? { label: "Entry pass", value: passCode(reg.id), Icon: Ticket, mono: true }
        : null,
      reg.checkedInAt
        ? {
            label: "Checked in",
            value: <LocalTime iso={reg.checkedInAt.toISOString()} />,
            Icon: CheckCircle2,
          }
        : null,
    ] as (Fact | null)[]
  ).filter((f): f is Fact => f !== null);

  return (
    <div className="space-y-3">
      <div className="surface relative overflow-hidden rounded-[32px] p-5 sm:p-6">
        <div
          aria-hidden="true"
          className="absolute -top-20 -right-16 size-48 rounded-full bg-[radial-gradient(closest-side,var(--glow-a),transparent)]"
        />
        <p className="text-muted relative flex items-center gap-2 text-[13px] font-medium">
          <span className={cn("size-2 rounded-full", DOT[reg.review])} /> Registration
        </p>
        <p className="text-paper relative mt-2 text-2xl font-semibold tracking-[-0.035em]">
          {review.label}
        </p>
        <p className="text-muted relative mt-1 text-sm leading-relaxed">{review.text}</p>

        <div className="relative mt-5">
          {nextPhase ? (
            <LiveCountdown
              to={(upcoming ? nextPhase.startsAt : nextPhase.endsAt).toISOString()}
              label={`${nextPhase.title} ${upcoming ? "starts" : "ends"} in`}
              doneLabel={upcoming ? `${nextPhase.title} is live` : `${nextPhase.title} closed`}
              size="sm"
            />
          ) : (
            <p className="bg-ink-3/50 text-muted rounded-2xl px-3 py-2.5 text-[13px]">
              Every phase has wrapped.
            </p>
          )}
        </div>

        <dl className="border-line relative mt-5 space-y-3.5 border-t pt-5">
          {facts.map(({ label, value, Icon, mono }) => (
            <div key={label} className="flex items-start gap-3">
              <span className="bg-ink-3 text-paper grid size-8 shrink-0 place-items-center rounded-xl">
                <Icon className="size-4" />
              </span>
              <div className="min-w-0">
                <dt className="text-subtle text-[12px]">{label}</dt>
                <dd
                  className={cn(
                    "text-paper text-sm leading-snug font-medium break-words",
                    mono && "font-mono tracking-[0.2em]",
                  )}
                >
                  {value}
                </dd>
                {mono && !reg.checkedInAt ? (
                  <p className="text-subtle mt-0.5 text-[12px]">
                    Show this code at the registration desk.
                  </p>
                ) : null}
              </div>
            </div>
          ))}
        </dl>

        {h.communityUrl && approved ? (
          <ButtonLink
            href={h.communityUrl}
            external
            variant="accent"
            className="relative mt-5 w-full"
          >
            <MessagesSquare className="size-4" /> Join the participant group
          </ButtonLink>
        ) : null}
      </div>

      {now <= h.endDate ? (
        <div className="px-2">
          <WithdrawButton programSlug={h.slug} programTitle={h.title} />
        </div>
      ) : null}
    </div>
  );
}
