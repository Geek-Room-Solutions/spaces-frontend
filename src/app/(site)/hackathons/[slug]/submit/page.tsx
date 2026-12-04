import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  Globe2,
  Lock,
  Pencil,
} from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { SwitchAccount } from "@/components/auth/switch-account";
import { AnswerList } from "@/components/event-form/answer-list";
import { EventSubmitForm } from "@/components/event-form/event-submit-form";
import { BannerImage } from "@/components/ui/banner-image";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { getEventForm } from "@/lib/api/forms";
import { getSession, requireSession } from "@/lib/auth";
import { formatLongRange, formatStamp } from "@/lib/dates";
import { FORM_CLOSED_LABEL, type ClosedReason } from "@/lib/programs";

export const dynamic = "force-dynamic";

type Params = { slug: string };

const CLOSED_TEXT: Record<ClosedReason, string> = {
  ended: "This edition has wrapped, so the form no longer takes responses.",
  deadline: "The deadline for this form has passed.",
  paused:
    "The organizers have paused submissions for now. Check back soon, or reach out to them if you have questions.",
  full: "This form no longer takes responses.",
};

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const program = (await getEventForm(slug))?.program;
  return { title: program ? `Submit · ${program.title}` : "Submit", robots: { index: false } };
}

function Notice({
  title,
  icon,
  children,
}: {
  title: string;
  icon?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="surface mt-6 rounded-[28px] p-6 sm:p-8">
      <span className="bg-orange-soft text-orange grid size-11 place-items-center rounded-2xl">
        {icon ?? <Lock className="size-5" />}
      </span>
      <p className="text-paper mt-5 text-xl font-semibold tracking-[-0.025em]">{title}</p>
      <div className="text-muted mt-2 space-y-5 text-[15px] leading-relaxed">{children}</div>
    </div>
  );
}

/**
 * The entry form of a form event: the event's banner, poster and name, then its questions.
 * Each account submits once. Events that allow edits reuse this form for revisions.
 */
export default async function SubmitPage({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<{ submitted?: string; edit?: string; updated?: string }>;
}) {
  const { slug } = await params;
  const { submitted, edit, updated } = await searchParams;
  const form = await getEventForm(slug);
  if (!form) notFound();
  const { program, target, fields, response, allowsResponseEdits } = form;
  const canEdit = allowsResponseEdits && target.kind === "form" && fields.length > 0;
  const editing = canEdit && edit === "1" && !!response;
  const here = `/hackathons/${slug}/submit`;
  // An open form needs an account (one response each); a closed one can explain itself.
  const session = target.kind === "form" ? await requireSession(here) : await getSession();

  const header = (
    <>
      <Link
        href={`/hackathons/${slug}`}
        className="text-muted hover:text-paper animate-fade-up inline-flex items-center gap-1.5 text-sm font-medium transition-colors"
      >
        <ArrowLeft className="size-4" /> Back to event
      </Link>

      <div className="surface animate-fade-up mt-6 overflow-hidden rounded-[32px] [animation-delay:60ms]">
        <div className="relative aspect-[21/9] w-full">
          <BannerImage src={program.banner} sizes="(min-width: 768px) 768px, 100vw" priority />
        </div>
        <div className="flex items-start gap-4 p-5 sm:p-7">
          {program.logo ? (
            <div className="border-line bg-ink-2 relative -mt-14 size-20 shrink-0 overflow-hidden rounded-2xl border-4 shadow-lg sm:-mt-16 sm:size-24">
              <Image src={program.logo} alt="" fill sizes="96px" className="object-cover" />
            </div>
          ) : null}
          <div className="min-w-0">
            <p className="eyebrow">
              {editing ? "Edit submission" : response ? "Your submission" : "Submission form"}
            </p>
            <h1 className="text-paper mt-1.5 text-[clamp(1.75rem,5vw,2.5rem)] leading-[1.05] font-semibold tracking-[-0.04em] text-balance">
              {program.title}
            </h1>
            <p className="text-muted mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px]">
              <span>{program.organizer}</span>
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
      </div>
    </>
  );

  let body: ReactNode;
  if (editing && response) {
    body = (
      <section className="surface mt-6 rounded-[28px] p-6 sm:p-8">
        <EventSubmitForm
          key={response.id}
          slug={program.slug}
          fields={fields}
          eventTitle={program.title}
          response={response}
        />
      </section>
    );
  } else if (response) {
    body = (
      <>
        {submitted || updated ? (
          <div
            role="status"
            className="bg-success-soft text-success mt-6 flex items-start gap-3 rounded-[20px] px-5 py-4 text-[15px]"
          >
            <CheckCircle2 className="mt-0.5 size-5 shrink-0" />
            <p>
              <span className="font-semibold">
                {updated ? "Changes saved." : "Response submitted."}
              </span>{" "}
              {updated ? "Your updated answers are below." : "Thanks for taking part."}
            </p>
          </div>
        ) : null}
        <section className="surface mt-6 rounded-[28px] p-6 sm:p-8">
          <div className="border-line flex flex-wrap items-center justify-between gap-3 border-b pb-5">
            <p className="text-paper flex items-center gap-2 font-semibold tracking-tight">
              <CheckCircle2 className="text-subtle size-4" /> Submitted
            </p>
            {canEdit ? (
              <ButtonLink href={`${here}?edit=1`} variant="accent" size="sm">
                <Pencil className="size-3.5" /> Edit submission
              </ButtonLink>
            ) : null}
            <p className="text-subtle flex items-center gap-1.5 text-[13px]">
              <Clock className="size-3.5" /> {formatStamp(response.submittedAt)} IST
            </p>
          </div>
          {allowsResponseEdits && target.kind === "closed" ? (
            <p className="text-muted mt-5 text-[13px]">{CLOSED_TEXT[target.reason]}</p>
          ) : null}
          <AnswerList answers={response.answers} className="mt-5" />
        </section>
      </>
    );
  } else if (target.kind === "closed") {
    body = (
      <Notice title={FORM_CLOSED_LABEL[target.reason]}>
        <p>{CLOSED_TEXT[target.reason]}</p>
        {session ? (
          <ButtonLink href="/hackathons" variant="ghost" size="sm">
            See open hackathons <ArrowUpRight className="size-3.5" />
          </ButtonLink>
        ) : (
          <ButtonLink href={`/auth?redirect=${encodeURIComponent(here)}`} variant="ghost" size="sm">
            Already submitted? Sign in to view it <ArrowUpRight className="size-3.5" />
          </ButtonLink>
        )}
      </Notice>
    );
  } else if (!fields.length) {
    body = (
      <Notice title="This form isn't ready yet">
        <p>The organizers are still putting the questions together. Check back soon.</p>
      </Notice>
    );
  } else {
    body = (
      <section className="surface mt-6 rounded-[28px] p-6 sm:p-8">
        <EventSubmitForm
          slug={program.slug}
          fields={fields}
          eventTitle={program.title}
          allowsResponseEdits={allowsResponseEdits}
        />
      </section>
    );
  }

  return (
    <section className="pt-32 pb-24 sm:pt-36">
      <Container className="max-w-3xl">
        {header}
        {session ? (
          <div className="text-muted mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-2 text-[13px]">
            <p>
              Signed in as <span className="text-paper font-medium">{session.user.email}</span>
              {response ? null : (
                <>
                  {" · "}
                  <SwitchAccount redirectTo={here} />
                </>
              )}
            </p>
            {target.kind === "form" && (!response || editing) ? (
              <p className="text-subtle">Closes {formatStamp(target.closesAt)} IST</p>
            ) : null}
          </div>
        ) : null}
        {body}
      </Container>
    </section>
  );
}
