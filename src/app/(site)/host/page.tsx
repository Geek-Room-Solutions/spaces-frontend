import {
  ArrowRight,
  Check,
  BarChart3,
  ClipboardList,
  FileText,
  Gavel,
  Link2,
  Megaphone,
  Rocket,
  Users,
} from "lucide-react";
import type { Metadata } from "next";

import { CtaBand } from "@/components/shared/cta-band";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { DarkStage } from "@/components/ui/dark-stage";
import { getSession } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Host an event",
  description:
    "Host a meetup, workshop, speaker session or hackathon on Geek Space. Manage your event page, registrations, agenda, check-in and analytics in one console.",
  path: "/host",
  eyebrow: "For organisers",
});

const STEPS = [
  {
    title: "Create your organization",
    text: "Your company, community or college. Invite teammates as owners, admins or members.",
  },
  {
    title: "Set up in five steps",
    text: "Name, format, venue, dates and participation rules. Start with an agenda suited to your event, with submission rounds for competition formats.",
  },
  {
    title: "Make the page yours",
    text: "Cover, logo, overview, tracks, prizes, sponsors, rules and FAQs, all from the console.",
  },
  {
    title: "Get reviewed, then share",
    text: "Submit for a quick review by the Geek Space team. Once approved it's listed, and referral links track every channel.",
  },
  {
    title: "Run the show",
    text: "Approve registrations, check in attendees and post announcements. Collect submissions when your event needs them.",
  },
  {
    title: "Wrap up your event",
    text: "Issue participation certificates. For competitions, export submissions, shortlist entries and publish winners.",
  },
];

const FEATURES = [
  {
    Icon: ClipboardList,
    title: "Registrations",
    text: "Custom questions, seat limits, deadlines and manual approval when you need it.",
  },
  {
    Icon: Users,
    title: "Teams",
    text: "Invite codes and email invites; builders manage their own teams.",
  },
  {
    Icon: FileText,
    title: "Submission rounds",
    text: "Per-round questions with links, text and dropdowns, editable until the deadline.",
  },
  {
    Icon: Gavel,
    title: "Judges & mentors",
    text: "Keep your panel on record, email them in one go and list them on the event page.",
  },
  {
    Icon: Megaphone,
    title: "Announcements",
    text: "Post to every participant dashboard and email them in one go.",
  },
  {
    Icon: BarChart3,
    title: "Analytics",
    text: "Views, conversion, daily registrations, colleges and submission rates.",
  },
  {
    Icon: Link2,
    title: "Referral links",
    text: "One link per partner or campus ambassador, with clicks and sign-ups.",
  },
  {
    Icon: Rocket,
    title: "Drafts and preview",
    text: "Build privately, preview exactly what participants will see, submit for review when ready.",
  },
];

/** A small, static picture of the organizer console. Plain HTML so it themes with the page. */
function ConsolePreview() {
  const nav = ["Overview", "Registrations", "Teams", "Submissions", "Results", "Analytics"];
  const stats = [
    { label: "Registrations", value: "3,712" },
    { label: "Teams", value: "1,631" },
    { label: "Submissions", value: "842" },
  ];
  const checklist = [
    { label: "Basics and dates", done: true },
    { label: "Tracks and prizes", done: true },
    { label: "Submission rounds", done: true },
    { label: "Publish", done: false },
  ];
  const bars = [32, 48, 40, 64, 56, 80, 72, 96, 88, 100, 76, 92];

  return (
    <div aria-hidden="true" className="glass rounded-[36px] p-2 sm:p-3">
      <div className="bg-ink-2 border-line grid grid-cols-1 overflow-hidden rounded-[28px] border md:grid-cols-[200px_1fr]">
        <div className="border-line hidden border-r p-4 md:block">
          <div className="flex items-center gap-2 px-2 pb-4">
            <span className="bg-orange size-6 rounded-lg" />
            <span className="text-paper text-sm font-semibold tracking-tight">Code Cubicle</span>
          </div>
          <ul className="space-y-0.5">
            {nav.map((item, i) => (
              <li
                key={item}
                className={cn(
                  "rounded-xl px-3 py-2 text-[13px]",
                  i === 0 ? "bg-ink-3 text-paper font-medium" : "text-subtle",
                )}
              >
                {item}
              </li>
            ))}
          </ul>
        </div>
        <div className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-4">
            <div className="text-left">
              <p className="text-subtle text-xs">Hackathon</p>
              <p className="text-paper text-lg font-semibold tracking-tight">Code Cubicle 6.0</p>
            </div>
            <span className="bg-success-soft text-success rounded-full px-3 py-1 text-xs font-semibold">
              Published
            </span>
          </div>
          <div className="mt-5 grid grid-cols-3 gap-3">
            {stats.map((st) => (
              <div key={st.label} className="bg-ink-3/70 rounded-2xl p-3 text-left sm:p-4">
                <p className="text-subtle text-[11px] sm:text-xs">{st.label}</p>
                <p className="text-paper mt-1 text-lg font-semibold tracking-tight sm:text-2xl">
                  {st.value}
                </p>
              </div>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-[1.4fr_1fr]">
            <div className="bg-ink-3/70 rounded-2xl p-4 text-left">
              <p className="text-subtle text-xs">Daily registrations</p>
              <div className="mt-4 flex h-24 items-end gap-1.5">
                {bars.map((h, i) => (
                  <span
                    key={i}
                    className={cn(
                      "flex-1 rounded-t-md",
                      i === bars.length - 3 ? "bg-orange" : "bg-ink-4",
                    )}
                    style={{ height: `${h}%` }}
                  />
                ))}
              </div>
            </div>
            <div className="bg-ink-3/70 hidden rounded-2xl p-4 text-left sm:block">
              <p className="text-subtle text-xs">Launch checklist</p>
              <ul className="mt-3 space-y-2.5">
                {checklist.map((c) => (
                  <li key={c.label} className="flex items-center gap-2.5 text-[13px]">
                    <span
                      className={cn(
                        "grid size-5 place-items-center rounded-full",
                        c.done ? "bg-paper text-ink" : "border-line-strong border",
                      )}
                    >
                      {c.done ? <Check className="size-3" strokeWidth={3} /> : null}
                    </span>
                    <span className={c.done ? "text-paper" : "text-subtle"}>{c.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default async function HostPage() {
  const session = await getSession();
  // The session already carries the active memberships (GET /me/session).
  const memberships = session?.memberships ?? [];
  const start = !session
    ? "/auth?redirect=/organizer/new"
    : memberships.length
      ? "/organizer"
      : "/organizer/new";

  return (
    <>
      <section className="pt-36 sm:pt-44">
        <Container className="flex flex-col items-center text-center">
          <p className="eyebrow animate-fade-up">For organisers</p>
          <h1 className="font-display text-paper animate-fade-up mt-4 max-w-4xl text-[clamp(2.75rem,7vw,5.5rem)] leading-[0.98] font-semibold tracking-[-0.05em] text-balance [animation-delay:80ms]">
            Host your event <span className="text-gradient">on Geek Space.</span>
          </h1>
          <p className="text-muted animate-fade-up mt-6 max-w-2xl text-lg leading-relaxed text-pretty [animation-delay:160ms] sm:text-xl">
            Bring your meetup, workshop, speaker session or hackathon to a 150K+ builder community.
            Manage registrations, your agenda, check-in and analytics in one console.
          </p>
          <div className="animate-fade-up mt-9 flex flex-wrap justify-center gap-3 [animation-delay:240ms]">
            <ButtonLink href={start} size="lg" variant="accent">
              Start hosting <ArrowRight className="size-4" />
            </ButtonLink>
            <ButtonLink href="/contact-us?topic=host" variant="ghost" size="lg">
              Want us to run it end to end?
            </ButtonLink>
          </div>
          <p className="text-subtle animate-fade-up mt-5 text-[13px] [animation-delay:280ms]">
            Free to start. Your draft stays private until you publish.
          </p>
        </Container>
        <Container className="animate-fade-up mt-16 [animation-delay:360ms] sm:mt-20">
          <div className="mx-auto max-w-[1080px]">
            <ConsolePreview />
          </div>
        </Container>
      </section>

      <section className="py-24 sm:py-32">
        <Container>
          <SectionHeading
            align="center"
            eyebrow="How it works"
            title="From idea"
            highlight="to finale."
            description="Six steps, all in one console. Most organisers publish their first draft the same day."
          />
          <ol className="mt-16 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {STEPS.map((step, i) => (
              <li key={step.title} className="surface reveal rounded-[32px] p-7 sm:p-8">
                <span className="text-orange text-sm font-semibold">Step {i + 1}</span>
                <h3 className="text-paper mt-3 text-xl font-semibold tracking-[-0.025em]">
                  {step.title}
                </h3>
                <p className="text-muted mt-2 text-[15px] leading-relaxed">{step.text}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <DarkStage>
        <Container>
          <SectionHeading
            eyebrow="The console"
            title="Everything you need,"
            highlight="in one place."
            description="Built for meetups, workshops, sessions and competitions, from the first registration to the last certificate."
          />
          <ul className="mt-14 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(({ Icon, title, text }) => (
              <li
                key={title}
                className="reveal border-line rounded-[28px] border bg-white/[0.04] p-6"
              >
                <span className="bg-orange-soft text-orange grid size-11 place-items-center rounded-2xl">
                  <Icon className="size-5" strokeWidth={1.75} />
                </span>
                <h3 className="text-paper mt-6 text-lg font-semibold tracking-[-0.02em]">
                  {title}
                </h3>
                <p className="text-muted mt-1.5 text-sm leading-relaxed">{text}</p>
              </li>
            ))}
          </ul>
        </Container>
      </DarkStage>

      <CtaBand
        title="Your draft is"
        highlight="five steps away."
        cta="Start hosting"
        href={start}
      />
    </>
  );
}
