import { ArrowRight, Check, LayoutDashboard, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";

import { FormatExplorer, FormatParam } from "@/components/companies/format-explorer";
import { LaunchConsole } from "@/components/companies/launch-console";
import { PartnerWall } from "@/components/companies/partner-wall";
import { Pipeline } from "@/components/companies/pipeline";
import { CountUp } from "@/components/motion/count-up";
import { CtaBand } from "@/components/shared/cta-band";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { companyStats, formats, includes } from "@/content/companies";
import { partnerTestimonials } from "@/content/testimonials";
import { indiaMap, worldMap } from "@/lib/maps";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "For companies",
  description:
    "Global online, India in-person and virtual hackathons, hiring challenges and meetups, run end to end by Geek Room for 150K+ builders, or hosted yourself on Spaces.",
  path: "/for-companies",
  eyebrow: "For companies",
});

// [lon, lat]: Delhi first (the hub), then where builders join from.
const WORLD = [
  [77.21, 28.61],
  [-122.42, 37.77],
  [-74.0, 40.71],
  [-0.12, 51.5],
  [13.4, 52.52],
  [3.38, 6.52],
  [55.27, 25.2],
  [103.82, 1.35],
  [139.69, 35.68],
  [151.21, -33.87],
  [-46.63, -23.55],
] as const;
// Finale city first (Delhi), then other cities we've run in.
const INDIA = [
  [77.21, 28.61],
  [77.59, 12.97],
  [78.49, 17.39],
  [76.72, 30.7],
  [85.82, 20.3],
  [72.88, 19.08],
  [80.27, 13.08],
] as const;

/** One picture per format for the proof grid, with its headline number. */
const proof = formats
  .flatMap((f) => f.examples.slice(0, 1).map((e) => ({ ...e, format: f.label })))
  .slice(0, 6);

export default function ForCompaniesPage() {
  const maps = { world: worldMap(WORLD), india: indiaMap(INDIA) };

  return (
    <>
      {/* Hero */}
      <section className="relative pt-32 sm:pt-40">
        <Container className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div>
            <p className="eyebrow animate-fade-up">For companies</p>
            <h1 className="font-display text-paper animate-fade-up mt-4 text-[clamp(2.6rem,5.6vw,4.6rem)] leading-[1] font-semibold tracking-[-0.05em] text-balance [animation-delay:80ms]">
              Put your product in <span className="text-gradient">builders&apos; hands.</span>
            </h1>
            <p className="text-muted animate-fade-up mt-5 max-w-xl text-lg leading-relaxed text-pretty [animation-delay:160ms]">
              Global online hackathons, finales in Indian cities, virtual rounds, hiring challenges
              and meetups. Geek Room runs them end to end for a community of 150K+ builders, or you
              host them yourself on Spaces.
            </p>
            <div className="animate-fade-up mt-8 flex flex-wrap gap-3 [animation-delay:240ms]">
              <ButtonLink href="/contact-us?topic=partnership" variant="accent" size="lg">
                Plan a program <ArrowRight className="size-4" />
              </ButtonLink>
              <ButtonLink href="#formats" variant="ghost" size="lg">
                See the formats
              </ButtonLink>
            </div>
          </div>
          <div className="animate-fade-up [animation-delay:200ms]">
            <LaunchConsole />
          </div>
        </Container>

        <Container className="mt-16">
          <dl className="surface grid grid-cols-2 gap-px overflow-hidden rounded-[24px] lg:grid-cols-4">
            {companyStats.map((s) => (
              <div key={s.label} className="bg-ink-2 flex flex-col p-6">
                <dt className="text-subtle order-2 mt-1 text-[13px]">{s.label}</dt>
                <dd className="text-paper text-[2.4rem] leading-none font-semibold tracking-[-0.05em]">
                  <CountUp value={s.value} suffix={s.suffix} />
                </dd>
              </div>
            ))}
          </dl>
        </Container>
      </section>

      {/* Formats */}
      <section id="formats" className="pt-24 sm:pt-32">
        <Container>
          <SectionHeading
            eyebrow="Formats"
            title="One team,"
            highlight="every format."
            description="Global, across India or at your office: pick what fits your goal, and see what it looked like for partners before you."
          />
          <div className="mt-10">
            <FormatExplorer maps={maps} />
            <Suspense fallback={null}>
              <FormatParam />
            </Suspense>
          </div>
        </Container>
      </section>

      {/* Pipeline */}
      <section id="pipeline" className="pt-24 sm:pt-32">
        <Container>
          <SectionHeading
            eyebrow="How it runs"
            title="From brief to report"
            highlight="in eight weeks."
            description="You bring the product and a few engineers. We handle everything else, from the first poster to the last project link."
          />
          <div className="mt-10">
            <Pipeline />
          </div>
        </Container>
      </section>

      {/* Proof */}
      <section id="proof" className="pt-24 sm:pt-32">
        <Container>
          <SectionHeading eyebrow="Case studies" title="Real programs." highlight="Real numbers." />
          <ul className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {proof.map((p, i) => (
              <li key={p.name} className="reveal" style={{ animationDelay: `${(i % 3) * 80}ms` }}>
                <article className="group relative aspect-[4/3] overflow-hidden rounded-[26px]">
                  <Image
                    src={p.image}
                    alt={p.name}
                    fill
                    sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"
                    className="object-cover transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.06]"
                  />
                  <div className="absolute inset-0 bg-[linear-gradient(to_top,rgb(0_0_0/0.94),rgb(0_0_0/0.6)_50%,rgb(0_0_0/0.15))]" />
                  <span className="absolute top-4 left-4 rounded-full bg-black/45 px-2.5 py-1 text-[11.5px] font-medium text-white backdrop-blur-md">
                    {p.format}
                  </span>
                  <div className="absolute inset-x-5 bottom-5 text-white">
                    <p className="text-[2.2rem] leading-none font-semibold tracking-[-0.05em]">
                      {p.stats[0].value}
                    </p>
                    <p className="mt-1 text-[13px] text-white/75">{p.stats[0].label}</p>
                    <p className="mt-3 text-lg font-semibold tracking-tight">{p.name}</p>
                    <p className="text-[12.5px] text-white/70">
                      {p.partner ? `${p.partner} · ` : ""}
                      {p.where}
                    </p>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* Partners and what they say */}
      <section className="pt-24 sm:pt-32">
        <Container>
          <SectionHeading
            eyebrow="Partners"
            title="Teams who've"
            highlight="built with us."
            description="Hover a tile with a dot to see what we ran together."
          />
          <PartnerWall className="mt-10" />
          <ul className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
            {partnerTestimonials.map((t) => (
              <li key={t.name} className="surface reveal flex flex-col rounded-[24px] p-6">
                <p className="text-paper flex-1 text-[15.5px] leading-relaxed">
                  &ldquo;{t.quote}&rdquo;
                </p>
                <div className="mt-5 flex items-center gap-3">
                  {t.avatar ? (
                    <Image
                      src={t.avatar}
                      alt=""
                      width={40}
                      height={40}
                      className="size-10 rounded-full object-cover"
                    />
                  ) : null}
                  <div>
                    <p className="text-paper text-sm font-semibold">{t.name}</p>
                    <p className="text-subtle text-[12.5px]">
                      {t.role}, {t.company}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* Two ways to work together */}
      <section className="pt-24 sm:pt-32">
        <Container>
          <SectionHeading eyebrow="Work with us" title="Two ways" highlight="to run it." />
          <div className="mt-10 grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="relative overflow-hidden rounded-[28px] bg-[linear-gradient(140deg,var(--gr-orange),#ff9d5c)] p-7 text-white sm:p-9">
              <Sparkles className="size-7" />
              <p className="mt-5 text-2xl font-semibold tracking-tight">Run by Geek Room</p>
              <p className="mt-2 max-w-md text-white/85">
                We design the tracks, reach the builders, shortlist, run the event and send the
                report. You show up with your product and a few engineers.
              </p>
              <ul className="mt-5 grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
                {includes.map((x) => (
                  <li key={x} className="flex gap-2 text-[14px] text-white/90">
                    <Check className="mt-0.5 size-4 shrink-0" strokeWidth={2.5} />
                    {x}
                  </li>
                ))}
              </ul>
              <ButtonLink
                href="/contact-us?topic=partnership"
                size="lg"
                className="mt-7 bg-white text-black hover:bg-white/90"
              >
                Plan a program <ArrowRight className="size-4" />
              </ButtonLink>
            </div>
            <div className="surface flex flex-col rounded-[28px] p-7 sm:p-9">
              <LayoutDashboard className="text-orange size-7" />
              <p className="text-paper mt-5 text-2xl font-semibold tracking-tight">
                Host it yourself on Spaces
              </p>
              <p className="text-muted mt-2 max-w-md">
                The same platform we run our events on: registration pages, teams, check-in,
                submissions, judging and results, in your own organizer console.
              </p>
              <ul className="mt-5 space-y-2">
                {[
                  "Event page and registrations",
                  "Teams, rounds and submissions",
                  "Judging, results and certificates",
                ].map((x) => (
                  <li key={x} className="text-paper flex gap-2 text-[14px]">
                    <Check className="text-orange mt-0.5 size-4 shrink-0" strokeWidth={2.5} />
                    {x}
                  </li>
                ))}
              </ul>
              <ButtonLink href="/host" variant="ghost" size="lg" className="mt-auto self-start">
                Start hosting <ArrowRight className="size-4" />
              </ButtonLink>
            </div>
          </div>
        </Container>
      </section>

      <CtaBand
        title="Tell us what you want"
        highlight="builders to make."
        cta="Plan a program"
        href="/contact-us?topic=partnership"
      />
    </>
  );
}
