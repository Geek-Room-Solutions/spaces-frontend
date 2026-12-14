import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Lock,
  Pencil,
  Sparkles,
  Users,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { LocalTime } from "@/components/ui/local-time";
import { AnswerList } from "@/components/event-form/answer-list";
import { RoundFormFill } from "@/components/event-form/round-form-fill";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { getRoundForm, getRoundProgress } from "@/lib/api/forms";
import { requireSession } from "@/lib/auth";
import { FORM_STATUS_LABEL, formsToDo } from "@/lib/rounds";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Round form", robots: { index: false } };

const STATUS_TONE = {
  submitted: "success",
  todo: "orange",
  upcoming: "teal",
  missed: "neutral",
  locked: "neutral",
} as const;

/**
 * One form of a round, for the team: answer it, see what was submitted, or change it while
 * it's open. After a save it says what's left in the round.
 */
export default async function RoundFormPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; form: string }>;
  searchParams: Promise<{ edit?: string; saved?: string }>;
}) {
  const { slug, form: formId } = await params;
  const { edit, saved } = await searchParams;
  const here = `/dashboard/${slug}/forms/${formId}`;
  await requireSession(here);
  const [data, progress] = await Promise.all([getRoundForm(slug, formId), getRoundProgress(slug)]);
  if (!progress) redirect(`/hackathons/${slug}`);
  if (!data) notFound();

  const { program, round, form, fields, response, canSubmit, blocked, team } = data;
  const back = `/dashboard/${slug}?tab=submissions`;
  const editing = canSubmit && (!response || edit === "1");
  const roundView = progress.rounds.find((r) => r.id === round.id);
  const remaining = roundView ? formsToDo(roundView).filter((f) => f.id !== form.id) : [];

  return (
    <section className="pt-28 pb-24 sm:pt-32">
      <Container className="max-w-3xl">
        <Link
          href={back}
          className="text-muted hover:text-paper inline-flex items-center gap-1.5 text-sm font-medium transition-colors"
        >
          <ArrowLeft className="size-4" /> {program.title} · rounds
        </Link>

        <header className="surface mt-5 rounded-[28px] p-6 sm:p-7">
          <p className="eyebrow">{round.title}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-3">
            <h1 className="text-paper text-[clamp(1.6rem,4.5vw,2.2rem)] leading-[1.1] font-semibold tracking-[-0.035em] text-balance">
              {form.title}
            </h1>
            <Badge tone={STATUS_TONE[form.status]}>{FORM_STATUS_LABEL[form.status]}</Badge>
          </div>
          {form.description ? (
            <p className="text-muted mt-3 text-[15px] leading-relaxed whitespace-pre-line">
              {form.description}
            </p>
          ) : null}
          <p className="text-subtle mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[13px]">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-3.5" /> Open <LocalTime iso={form.windowStart} /> →{" "}
              <LocalTime iso={form.windowEnd} />
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Users className="size-3.5" />
              {team.solo ? "Your response" : `One response for team ${team.name}`}
            </span>
            <span>{form.required ? "Required to be eligible" : "Optional"}</span>
          </p>
        </header>

        {saved ? (
          <div
            role="status"
            className="bg-success-soft text-paper mt-6 space-y-3 rounded-[20px] px-5 py-4 text-[15px]"
          >
            <p className="flex items-start gap-3">
              <CheckCircle2 className="text-success mt-0.5 size-5 shrink-0" />
              <span>
                <span className="font-semibold">
                  {saved === "created" ? "Response submitted." : "Changes saved."}
                </span>{" "}
                {remaining.length
                  ? `${remaining.length} more required ${remaining.length === 1 ? "form" : "forms"} to go in ${round.title}.`
                  : roundView?.eligible
                    ? `Your ${team.solo ? "entry" : "team"} is eligible in ${round.title}. The organizers will announce who moves on.`
                    : "Thanks!"}
              </span>
            </p>
            {remaining.length ? (
              <ul className="space-y-1.5 pl-8">
                {remaining.map((f) => (
                  <li key={f.id}>
                    <Link
                      href={`/dashboard/${slug}/forms/${f.id}`}
                      className="text-orange inline-flex items-center gap-1 font-medium hover:underline"
                    >
                      {f.title} <ArrowRight className="size-3.5" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}

        {blocked && !response ? (
          <div className="surface mt-6 flex items-start gap-3 rounded-[24px] p-6">
            <Lock className="text-subtle mt-0.5 size-5 shrink-0" />
            <div>
              <p className="text-paper font-semibold">You can&apos;t answer this form right now</p>
              <p className="text-muted mt-1 text-[15px] leading-relaxed">{blocked}</p>
              <ButtonLink href={back} variant="ghost" size="sm" className="mt-4">
                Back to rounds
              </ButtonLink>
            </div>
          </div>
        ) : editing ? (
          <section className="surface mt-6 rounded-[28px] p-6 sm:p-8">
            {response ? (
              <p className="text-muted mb-6 flex items-center gap-2 text-[13px]">
                <Pencil className="size-3.5" /> Editing the response submitted{" "}
                <LocalTime iso={response.submittedAt} />. Your teammates see the changes too.
              </p>
            ) : null}
            <RoundFormFill
              slug={slug}
              formId={form.id}
              formTitle={form.title}
              fields={fields}
              response={response}
              teamName={team.name}
              solo={team.solo}
              cancelHref={response ? here : back}
            />
          </section>
        ) : response ? (
          <section className="surface mt-6 rounded-[28px] p-6 sm:p-8">
            <div className="border-line flex flex-wrap items-center justify-between gap-3 border-b pb-5">
              <p className="text-paper flex items-center gap-2 font-semibold tracking-tight">
                <CheckCircle2 className="text-success size-4" /> Submitted{" "}
                <span className="text-subtle text-[13px] font-normal">
                  <LocalTime iso={response.submittedAt} />
                  {response.updatedAt !== response.submittedAt ? (
                    <>
                      {" "}
                      · last changed <LocalTime iso={response.updatedAt} />
                    </>
                  ) : null}
                </span>
              </p>
              {canSubmit ? (
                <ButtonLink href={`${here}?edit=1`} variant="accent" size="sm">
                  <Pencil className="size-3.5" /> Edit answers
                </ButtonLink>
              ) : null}
            </div>
            {blocked ? (
              <p className="text-muted mt-5 flex items-center gap-2 text-[13px]">
                <Lock className="size-3.5" /> {blocked}
              </p>
            ) : null}
            {response.editedAt ? (
              <p className="text-subtle mt-3 flex items-center gap-2 text-[13px]">
                <Sparkles className="size-3.5" /> The organizers corrected these answers on{" "}
                <LocalTime iso={response.editedAt} />.
              </p>
            ) : null}
            <AnswerList answers={response.answers} className="mt-5" />
          </section>
        ) : null}
      </Container>
    </section>
  );
}
