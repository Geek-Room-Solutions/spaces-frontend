import { ArrowLeft, ArrowUpRight, CalendarDays, Globe2, Lock } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { ReactNode } from "react";

import { LocalTime } from "@/components/ui/local-time";
import { SwitchAccount } from "@/components/auth/switch-account";
import { VerifyEmailNotice } from "@/components/auth/verify-email-notice";
import { RegistrationForm } from "@/components/registration/registration-form";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { getRegistrationForm } from "@/lib/api/registrations";
import { getSession, requireSession } from "@/lib/auth";
import { formatLongRange } from "@/lib/dates";
import { eligibilityRules } from "@/lib/eligibility";
import {
  CLOSED_LABEL,
  getRegistrationTarget,
  isEmailAllowed,
  seatsLeft,
  type ClosedReason,
} from "@/lib/programs";
import { formatNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Params = { slug: string };

const CLOSED_TEXT: Record<ClosedReason, string> = {
  ended: "This edition has wrapped. Check out what's open right now.",
  deadline: "The registration deadline has passed for this program.",
  paused:
    "The organizers have paused new registrations for now. Check back soon, or reach out to them if you have questions.",
  full: "Every seat has been taken. The organizers may open more, so check back later.",
};

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  // Published only: draft titles must not leak through the tab title.
  const program = (await getRegistrationForm(slug))?.program;
  return { title: program ? `Register · ${program.title}` : "Register", robots: { index: false } };
}

function Notice({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="surface mt-4 rounded-[28px] p-6 sm:p-8">
      <span className="bg-orange-soft text-orange grid size-11 place-items-center rounded-2xl">
        <Lock className="size-5" />
      </span>
      <p className="text-paper mt-5 text-xl font-semibold tracking-[-0.025em]">{title}</p>
      <div className="text-muted mt-2 space-y-5 text-[15px] leading-relaxed">{children}</div>
    </div>
  );
}

export default async function RegisterPage({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<{ code?: string }>;
}) {
  const { slug } = await params;
  const { code } = await searchParams;
  // Published program plus this builder's state for it (registered, rejected, questions…).
  const [form] = await Promise.all([getRegistrationForm(slug), getSession()]);
  if (!form) notFound();
  const { program } = form;

  const target = getRegistrationTarget(program);
  const here = `/hackathons/${slug}/register${code ? `?code=${encodeURIComponent(code)}` : ""}`;
  // Closed programs don't need an account to explain why, but a registered builder
  // landing here late should still end up on their dashboard.
  const session = target.kind === "platform" ? await requireSession(here) : await getSession();
  if (session && form.registered) {
    // Already registered: an invite link still lands them on the join form.
    const invite = code && /^[A-Za-z0-9]{6}$/.test(code) ? code.toUpperCase() : null;
    redirect(invite ? `/dashboard/${slug}?tab=team&code=${invite}` : `/dashboard/${slug}`);
  }

  const header = (
    <>
      <Link
        href={`/hackathons/${slug}`}
        className="text-muted hover:text-paper animate-fade-up inline-flex items-center gap-1.5 text-sm font-medium transition-colors"
      >
        <ArrowLeft className="size-4" /> Back to program
      </Link>

      <p className="eyebrow animate-fade-up mt-8 [animation-delay:60ms]">
        {target.kind === "closed" ? "Registration closed" : "Registration"}
      </p>
      <h1 className="text-paper animate-fade-up mt-2 text-[clamp(2.25rem,6vw,3.5rem)] leading-[1.02] font-semibold tracking-[-0.045em] text-balance [animation-delay:100ms]">
        {target.kind === "closed" ? null : "Join "}
        <span className="text-gradient">{program.title}</span>
      </h1>

      <div className="glass animate-fade-up mt-8 flex items-center gap-4 rounded-[24px] p-3 [animation-delay:160ms]">
        <div className="relative aspect-video w-28 shrink-0 overflow-hidden rounded-2xl bg-[#0b0b0c] sm:w-36">
          <Image src={program.banner} alt="" fill sizes="144px" className="object-cover" />
        </div>
        <div className="min-w-0 pr-2">
          <p className="text-subtle text-[12px] font-medium">Registering for</p>
          <p className="text-paper truncate text-[17px] font-semibold tracking-tight">
            {program.title}
          </p>
          <p className="text-muted mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px]">
            <span className="flex items-center gap-1.5">
              <CalendarDays className="size-3.5" />
              {program.dateLabel ?? formatLongRange(program.startDate, program.endDate)}
            </span>
            <span className="flex items-center gap-1.5 capitalize">
              <Globe2 className="size-3.5" />
              {program.mode}
            </span>
          </p>
        </div>
      </div>
    </>
  );

  if (target.kind !== "platform" || !session) {
    return (
      <section className="pt-32 pb-24 sm:pt-36">
        <Container className="max-w-3xl">
          {header}
          {target.kind === "external" ? (
            <Notice title="Registrations happen on the partner's site">
              <p>This program takes registrations on its own event page.</p>
              <ButtonLink href={target.href} external variant="accent" size="sm">
                Continue to event page <ArrowUpRight className="size-3.5" />
              </ButtonLink>
            </Notice>
          ) : target.kind === "closed" ? (
            <Notice title={CLOSED_LABEL[target.reason]}>
              <p>{CLOSED_TEXT[target.reason]}</p>
              <ButtonLink href="/hackathons" variant="ghost" size="sm">
                See open hackathons <ArrowUpRight className="size-3.5" />
              </ButtonLink>
            </Notice>
          ) : null}
        </Container>
      </section>
    );
  }

  const { user } = session;
  const allowed = isEmailAllowed(user.email, program.allowedDomains);
  // A domain allow-list only means something once the address is proven to be theirs.
  const needsVerification = !!program.allowedDomains?.length && !user.emailVerified;
  const { rejected, questions, lastPhone } = form;
  const rules = eligibilityRules(program);
  const seats = seatsLeft(program);

  return (
    <section className="pt-32 pb-24 sm:pt-36">
      <Container className="max-w-3xl">
        {header}

        <div className="text-muted mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-2 text-[13px]">
          <p>
            Signed in as <span className="text-paper font-medium">{user.email}</span> ·{" "}
            <SwitchAccount redirectTo={here} />
          </p>
          <p className="text-subtle">
            {target.kind === "platform" ? (
              <>
                Closes <LocalTime iso={target.closesAt} />
              </>
            ) : null}
            {seats !== undefined ? ` · ${formatNumber(seats)} seats left` : null}
          </p>
        </div>

        {rejected ? (
          <Notice title="Registration not accepted">
            <p>
              The organizers reviewed your earlier registration for this program and weren&apos;t
              able to accept it. Reach out to them if you think that&apos;s a mistake.
            </p>
          </Notice>
        ) : !allowed ? (
          <Notice title="This program has a restricted entry list">
            <p>
              Only {program.allowedDomains!.map((d) => `@${d}`).join(", ")} email addresses can
              register. You&apos;re signed in as {user.email}; switch to your college or company
              account to continue.
            </p>
          </Notice>
        ) : needsVerification ? (
          <div className="mt-8">
            <VerifyEmailNotice
              email={user.email}
              reason="This program is limited to certain email domains, so confirm your address before registering."
            />
          </div>
        ) : (
          <div className="mt-6">
            {rules.length ? (
              <div className="bg-ink-3/60 text-muted mb-4 rounded-[20px] px-5 py-4 text-[13px] leading-relaxed">
                <span className="text-paper font-semibold">Who can join: </span>
                {rules.join(" · ")}
              </div>
            ) : null}
            <RegistrationForm
              programSlug={program.slug}
              programTitle={program.title}
              maxTeamSize={program.teamSize?.max ?? 4}
              minTeamSize={program.teamSize?.min ?? 1}
              teams={program.participation !== "individual"}
              inviteCode={code?.toUpperCase().slice(0, 6)}
              requireApproval={program.requireApproval ?? false}
              hasRules={!!program.rules?.length}
              roles={program.eligibleRoles}
              questions={questions.map((q) => ({
                id: q.id,
                label: q.label,
                helpText: q.helpText,
                type: q.type,
                required: q.required,
                options: q.options,
                showIf: q.showIf,
              }))}
              user={{
                name: user.name,
                email: user.email,
                role: user.role,
                organisation: user.organisation,
                country: user.country,
                gender: user.gender,
                phone: user.phone ?? lastPhone,
                graduationYear: user.graduationYear,
                jobTitle: user.jobTitle,
                experienceYears: user.experienceYears,
                links: {
                  github: user.githubUrl,
                  linkedin: user.linkedinUrl,
                  twitter: user.twitterUrl,
                  portfolio: user.portfolioUrl,
                },
              }}
            />
          </div>
        )}
      </Container>
    </section>
  );
}
