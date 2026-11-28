import { Handshake, Lightbulb, Rocket, Users } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";

import { LinkedInIcon, XIcon } from "@/components/brand/social-icons";
import { CtaBand } from "@/components/shared/cta-band";
import { FaqList } from "@/components/shared/faq-list";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { DarkStage } from "@/components/ui/dark-stage";
import { siteConfig } from "@/config/site";
import { chapters, faqs, milestones, speakers, team } from "@/content/community";
import { growthNumbers } from "@/content/stats";
import { hackerTestimonials } from "@/content/testimonials";
import { cn, formatNumber } from "@/lib/utils";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "About Geek Room",
  description:
    "Geek Room began in 2023 as a WhatsApp group at MSIT. Today it's a global community of 150K+ builders from 500+ companies and 1000+ colleges, backed by 80+ partner companies.",
  path: "/about-us",
  eyebrow: "About",
});

const headline = [
  { value: "1,50,000+", label: "Builders" },
  { value: "4.5★", label: "Average event rating" },
  { value: "70+", label: "Events run" },
  { value: "500+", label: "Companies in our hackathons" },
];

const values = [
  {
    Icon: Lightbulb,
    title: "Learn",
    text: "Workshops, speaker sessions and mentors who've shipped what you're trying to build.",
  },
  {
    Icon: Users,
    title: "Connect",
    text: "A room full of people who think alike: teammates, co-founders and future colleagues.",
  },
  {
    Icon: Rocket,
    title: "Grow",
    text: "Hackathons that turn into internships, jobs and companies, not just certificates.",
  },
  {
    Icon: Handshake,
    title: "Give back",
    text: "Chapters run by builders for builders, so the next group chat gets its start too.",
  },
];

const socialLink =
  "text-subtle hover:text-paper hover:bg-ink-3 grid size-7 place-items-center rounded-full transition-colors";

export default function AboutPage() {
  const max = Math.log10(Math.max(...growthNumbers.map((n) => n.value)));

  return (
    <>
      {/* Story */}
      <section className="pt-36 sm:pt-44">
        <Container className="flex flex-col items-center text-center">
          <p className="eyebrow animate-fade-up">Since 2023</p>
          <h1 className="font-display text-paper animate-fade-up mt-4 max-w-4xl text-[clamp(2.75rem,7vw,5.5rem)] leading-[0.98] font-semibold tracking-[-0.05em] text-balance [animation-delay:80ms]">
            From a group chat to <span className="text-gradient">150K+ builders.</span>
          </h1>
          <p className="text-muted animate-fade-up mt-6 max-w-2xl text-lg leading-relaxed text-pretty [animation-delay:160ms] sm:text-xl">
            Geek Room started in 2023 with one goal: bring together everyone in tech who thinks
            alike. What began as a WhatsApp group for MSIT students is now a global builder
            community: 150K+ developers and founders from 500+ companies and 1000+ colleges
            globally, 80+ partner companies and online hackathons open to builders worldwide.
          </p>
        </Container>

        <Container className="animate-fade-up mt-16 [animation-delay:280ms]">
          <div className="surface mx-auto max-w-[1080px] rounded-[36px] p-2 sm:p-3">
            <div className="bg-ink-3 relative aspect-[16/10] overflow-hidden rounded-[28px] sm:aspect-[16/7]">
              <Image
                src="/images/home/developers.jpg"
                alt="Builders at a Geek Room hackathon"
                fill
                priority
                sizes="(min-width: 1080px) 1060px, 100vw"
                className="object-cover"
              />
            </div>
            <dl className="grid grid-cols-2 gap-y-6 px-4 py-8 sm:px-6 lg:grid-cols-4">
              {headline.map((s) => (
                <div key={s.label} className="text-center">
                  <dd className="text-paper text-3xl font-semibold tracking-[-0.045em] sm:text-4xl">
                    {s.value}
                  </dd>
                  <dt className="text-subtle mt-1 text-[13px]">{s.label}</dt>
                </div>
              ))}
            </dl>
          </div>
        </Container>
      </section>

      {/* Values */}
      <section className="pt-24 sm:pt-32">
        <Container>
          <SectionHeading
            align="center"
            eyebrow="What we believe"
            title="Learn. Connect."
            highlight="Grow."
            description="Four ideas behind every event, chapter and community channel we run."
          />
          <ul className="mt-14 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {values.map(({ Icon, title, text }) => (
              <li key={title} className="surface reveal rounded-[32px] p-7">
                <span className="bg-orange-soft text-orange grid size-12 place-items-center rounded-2xl">
                  <Icon className="size-[22px]" strokeWidth={1.75} />
                </span>
                <h2 className="text-paper mt-8 text-xl font-semibold tracking-[-0.025em]">
                  {title}
                </h2>
                <p className="text-muted mt-2 text-[15px] leading-relaxed">{text}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* Timeline */}
      <section className="py-24 sm:py-32">
        <Container className="grid grid-cols-1 gap-12 lg:grid-cols-[1fr_1.5fr] lg:gap-16">
          <div className="lg:sticky lg:top-32 lg:self-start">
            <SectionHeading
              eyebrow="Our story"
              title="The story"
              highlight="so far."
              description="Along the way we've hit plenty of milestones and built lasting relationships with partners and, above all, with our members."
            />
          </div>
          <ol className="space-y-3">
            {milestones.map((m, i) => (
              <li key={m.date} className="surface reveal flex gap-5 rounded-[24px] p-5 sm:p-6">
                <span
                  className={cn(
                    "h-fit shrink-0 rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap",
                    i === milestones.length - 1 ? "bg-orange text-white" : "bg-ink-3 text-paper",
                  )}
                >
                  {m.date}
                </span>
                <p className="text-muted text-[15px] leading-relaxed">{m.text}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* Numbers on an always-dark stage */}
      <DarkStage>
        <Container>
          <SectionHeading
            eyebrow="By the numbers"
            title="Numbers that"
            highlight="compound."
            description="Three years of events, measured. Bars use a log scale so every figure stays readable."
          />
          <ul className="mt-14 space-y-8">
            {growthNumbers.map((n) => (
              <li
                key={n.label}
                className="reveal grid grid-cols-1 items-center gap-3 sm:grid-cols-[minmax(0,300px)_1fr] sm:gap-10"
              >
                <div>
                  <p className="text-paper text-4xl font-semibold tracking-[-0.05em] sm:text-5xl">
                    {formatNumber(n.value)}
                    <span className="text-orange">+</span>
                  </p>
                  <p className="text-muted mt-1 text-sm">{n.label}</p>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-white/[0.07]">
                  <div
                    className="h-full rounded-full bg-[linear-gradient(90deg,var(--gr-orange),#ffb07a)]"
                    style={{ width: `${(Math.log10(n.value) / max) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </Container>
      </DarkStage>

      {/* Chapters */}
      <section className="py-24 sm:py-32">
        <Container>
          <SectionHeading
            eyebrow="Colleges"
            title="1000+ colleges,"
            highlight="one network."
            description="Online, Geek Room is open to builders anywhere. Offline, local chapters host their own hackathons, workshops and talks, and plug into the wider network."
          />
          <ul className="mt-12 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {chapters.map((c) => (
              <li key={c.name} className="surface reveal rounded-[24px] p-6">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-paper text-lg font-semibold tracking-[-0.02em]">{c.name}</p>
                  <span className="bg-ink-3 text-muted shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium">
                    {c.city}
                  </span>
                </div>
                <p className="text-muted mt-2 text-sm">{c.note}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* Team */}
      <section id="team" className="pb-24 sm:pb-32">
        <Container>
          <SectionHeading
            align="center"
            eyebrow="The team"
            title="The people behind"
            highlight="the room."
            description="The team that turned a group chat into a global community."
          />
          <ul className="mt-14 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {team.map((m) => (
              <li key={m.name} className="group reveal">
                <div className="bg-ink-3 relative aspect-[4/5] overflow-hidden rounded-[28px]">
                  <Image
                    src={m.photo}
                    alt={m.name}
                    fill
                    sizes="(min-width: 1024px) 240px, 50vw"
                    className="object-cover grayscale transition-[filter,transform] duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.03] group-hover:grayscale-0"
                  />
                </div>
                <div className="mt-3 flex items-center justify-between gap-2 px-1">
                  <p className="text-paper text-sm font-semibold tracking-tight">{m.name}</p>
                  <div className="flex gap-1">
                    {m.linkedin ? (
                      <a
                        href={m.linkedin}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${m.name} on LinkedIn`}
                        className={socialLink}
                      >
                        <LinkedInIcon className="size-3.5" />
                      </a>
                    ) : null}
                    {m.x ? (
                      <a
                        href={m.x}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${m.name} on X`}
                        className={socialLink}
                      >
                        <XIcon className="size-3.5" />
                      </a>
                    ) : null}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* Speakers */}
      <section className="pb-24 sm:pb-32">
        <Container>
          <div className="surface rounded-[40px] px-6 py-16 sm:px-12">
            <SectionHeading
              align="center"
              eyebrow="Speakers"
              title="Voices"
              highlight="on stage."
              description="Engineers, founders and data scientists who've given talks and mentored at Geek Room. 35+ so far."
            />
            <ul className="mt-12 grid grid-cols-2 gap-8 sm:grid-cols-3 lg:grid-cols-5">
              {speakers.map((sp) => (
                <li key={sp.name} className="reveal text-center">
                  <div className="bg-ink-3 relative mx-auto aspect-square w-full max-w-[160px] overflow-hidden rounded-full">
                    <Image
                      src={sp.photo}
                      alt={sp.name}
                      fill
                      sizes="160px"
                      className="object-cover"
                    />
                  </div>
                  <p className="text-paper mt-4 text-sm font-semibold tracking-tight">{sp.name}</p>
                  <p className="text-subtle mt-0.5 text-xs">{sp.role}</p>
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </section>

      {/* Reviews */}
      <section className="pb-24 sm:pb-32">
        <Container>
          <SectionHeading
            eyebrow="Reviews"
            title="Reviews"
            highlight="speak for us."
            description="What hackers told us after thirty-six hours, a lot of coffee and a demo on stage."
          />
          <ul className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {hackerTestimonials.map((t) => (
              <li key={t.event} className="surface reveal flex flex-col rounded-[32px] p-7">
                <p className="text-paper flex-1 text-[17px] leading-relaxed tracking-[-0.01em]">
                  &ldquo;{t.quote}&rdquo;
                </p>
                <p className="text-subtle mt-6 text-[13px] font-medium">Hacker at {t.event}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* FAQ */}
      <section className="pb-8">
        <Container className="grid grid-cols-1 gap-12 lg:grid-cols-[1fr_1.5fr] lg:gap-16">
          <div>
            <SectionHeading
              eyebrow="FAQ"
              title="Questions,"
              highlight="answered."
              description="Still curious? Our inbox is always open."
            />
            <a
              href={`mailto:${siteConfig.email}`}
              className="text-orange hover:text-orange-deep mt-6 inline-block text-sm font-medium underline underline-offset-4"
            >
              {siteConfig.email}
            </a>
          </div>
          <FaqList faqs={faqs} numbered />
        </Container>
      </section>

      <CtaBand
        title="Learn. Connect."
        highlight="Grow."
        cta="Join community"
        href={siteConfig.communityUrl}
      />
    </>
  );
}
