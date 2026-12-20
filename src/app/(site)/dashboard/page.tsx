import { ArrowRight, ArrowUpRight, LayoutDashboard } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import { BannerImage } from "@/components/ui/banner-image";
import Link from "next/link";

import { VerifyEmailNotice } from "@/components/auth/verify-email-notice";
import { SignOutButton } from "@/components/dashboard/sign-out-button";
import { MyDoomsdayPasses } from "@/components/doomsday/my-doomsday-passes";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { getMyPrograms } from "@/lib/api/registrations";
import { requireSession } from "@/lib/auth";
import { formatLongRange } from "@/lib/dates";
import { DOOMSDAY_PASSES } from "@/lib/doomsday";
import { profileCompleteness, profileGaps } from "@/lib/profile";
import { getProgramStatus } from "@/lib/programs";
import { initials } from "@/lib/utils";
import { eventsWithMyResults } from "@/server/round-results";

export const metadata: Metadata = { title: "My Programs", robots: { index: false } };
export const dynamic = "force-dynamic";

const REVIEW_BADGE = {
  approved: { tone: "success", label: "Registered" },
  pending: { tone: "teal", label: "Under review" },
  rejected: { tone: "neutral", label: "Not selected" },
  waitlisted: { tone: "teal", label: "Waitlisted" },
} as const;

export default async function DashboardPage() {
  const session = await requireSession("/dashboard");
  const { user } = session;
  // Accepts pending organization invites for this address first, then lists registrations
  // (newest first) with their programs and the organization memberships.
  const { registrations, programs, memberships } = await getMyPrograms();
  const gaps = profileGaps(user);
  // Round results from events this builder submitted to without registering (form events).
  const resultsOnly = eventsWithMyResults(user.email).filter(
    (r) => !programs.some((p) => p?.slug === r.slug),
  );
  // Registrations that come with a Doomsday pass (the section hides itself once the edition ends).
  const passes = programs.flatMap((p) =>
    p && DOOMSDAY_PASSES[p.slug] ? [{ slug: p.slug, title: p.title }] : [],
  );

  return (
    <section className="pt-32 pb-24 sm:pt-36">
      <Container className="max-w-5xl">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="flex items-center gap-4">
            {user.image ? (
              <Image
                src={user.image}
                alt=""
                width={56}
                height={56}
                className="size-14 rounded-full"
              />
            ) : (
              <span className="bg-orange text-ink grid size-14 place-items-center rounded-full text-lg font-bold">
                {initials(user.name)}
              </span>
            )}
            <div>
              <p className="text-subtle font-mono text-[11px] tracking-wider uppercase">
                My Programs
              </p>
              <h1 className="text-paper text-2xl font-bold sm:text-3xl">
                Hey, {user.name.split(" ")[0]}
              </h1>
              <p className="text-muted text-sm">{user.email}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <ButtonLink href="/hackathons" size="sm">
              Browse hackathons
            </ButtonLink>
            <SignOutButton />
          </div>
        </div>

        {user.emailVerified ? null : (
          <div className="mt-8">
            <VerifyEmailNotice
              email={user.email}
              reason="Organizer access shared with your email applies once it's confirmed."
            />
          </div>
        )}

        {gaps.length > 2 ? (
          <Link
            href="/profile"
            className="group border-line bg-ink-2 hover:border-orange/50 mt-8 flex items-center gap-4 rounded-2xl border p-5 transition-colors"
          >
            <span className="border-orange text-orange grid size-12 shrink-0 place-items-center rounded-full border-2 font-mono text-xs">
              {profileCompleteness(user)}%
            </span>
            <span className="flex-1">
              <span className="text-paper block font-semibold">Finish your builder profile</span>
              <span className="text-subtle block text-xs">
                Registration forms fill themselves in, and organizers see your skills and resume.
                Missing: {gaps.slice(0, 3).join(", ")}
                {gaps.length > 3 ? "…" : ""}
              </span>
            </span>
            <ArrowRight className="text-subtle group-hover:text-orange size-5 shrink-0" />
          </Link>
        ) : null}

        {memberships.length ? (
          <div className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {memberships.length ? (
              <Link
                href="/organizer"
                className="group border-line bg-ink-2 hover:border-orange/50 flex items-center gap-4 rounded-2xl border p-5 transition-colors"
              >
                <LayoutDashboard className="text-orange size-6" />
                <span className="flex-1">
                  <span className="text-paper block font-semibold">Organizer console</span>
                  <span className="text-subtle block text-xs">
                    {memberships.map((m) => m.name).join(", ")}
                  </span>
                </span>
                <ArrowUpRight className="text-subtle group-hover:text-orange size-5" />
              </Link>
            ) : null}
          </div>
        ) : null}

        <MyDoomsdayPasses passes={passes} holder={user.name} />

        {resultsOnly.map((r) => (
          <Link
            key={r.slug}
            href={`/dashboard/${r.slug}`}
            className="group border-orange/40 bg-orange/10 hover:border-orange mt-10 flex items-center justify-between gap-4 rounded-2xl border p-5 transition-colors"
          >
            <div>
              <p className="text-orange text-[12px] font-semibold tracking-wider uppercase">
                Results are out
              </p>
              <p className="text-paper mt-1 font-semibold">Infer-a-thon · {r.title}</p>
              <p className="text-muted text-sm">Your team&apos;s rank, scores and certificate.</p>
            </div>
            <ArrowRight className="text-orange size-5 shrink-0 transition-transform group-hover:translate-x-1" />
          </Link>
        ))}

        {registrations.length ? (
          <ul className="mt-10 space-y-4">
            {registrations.map((reg, i) => {
              const program = programs[i];
              if (!program) return null;
              const badge = REVIEW_BADGE[reg.review];
              const status = getProgramStatus(program);
              return (
                <li key={reg.id}>
                  <Link
                    href={`/dashboard/${program.slug}`}
                    className="group border-line bg-ink-2 hover:border-orange/50 grid grid-cols-1 overflow-hidden rounded-2xl border transition-colors sm:grid-cols-[220px_1fr]"
                  >
                    <span className="bg-ink-3 relative block aspect-video sm:aspect-auto">
                      <BannerImage src={program.banner} sizes="220px" />
                    </span>
                    <span className="flex flex-col justify-between gap-4 p-5">
                      <span>
                        <span className="flex flex-wrap gap-2">
                          <Badge tone={badge.tone}>{badge.label}</Badge>
                          {status === "live" ? <Badge tone="orange">Live now</Badge> : null}
                          {status === "ended" ? <Badge>Ended</Badge> : null}
                        </span>
                        <span className="text-paper group-hover:text-orange mt-3 block text-xl font-bold transition-colors">
                          {program.title}
                        </span>
                        <span className="text-muted mt-1 block text-sm">
                          {formatLongRange(program.startDate, program.endDate)}
                          {reg.team ? ` · Team ${reg.team.name}` : " · Solo"}
                        </span>
                      </span>
                      <span className="text-orange flex items-center gap-1.5 font-mono text-[11px] tracking-wider uppercase">
                        Open program dashboard <ArrowRight className="size-3.5" />
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="border-line-strong mt-10 rounded-2xl border border-dashed px-6 py-20 text-center">
            <p className="text-paper text-lg font-semibold">No programs yet</p>
            <p className="text-muted mt-2 text-sm">
              Find a hackathon, vibe-a-thon or meetup and register with your team.
            </p>
            <ButtonLink href="/hackathons" variant="accent" className="mt-6">
              Discover programs <ArrowRight className="size-4" />
            </ButtonLink>
          </div>
        )}
      </Container>
    </section>
  );
}
