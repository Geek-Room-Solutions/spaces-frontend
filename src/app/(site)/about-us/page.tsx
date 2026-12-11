import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";

import { LinkedInIcon, XIcon } from "@/components/brand/social-icons";
import { ChapterMap } from "@/components/community/chapter-map";
import { GrowthCurve } from "@/components/community/growth-curve";
import { StoryTimeline } from "@/components/community/story-timeline";
import { CountUp } from "@/components/motion/count-up";
import { CtaBand } from "@/components/shared/cta-band";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Marquee } from "@/components/ui/marquee";
import { SectionHeading } from "@/components/ui/section-heading";
import { siteConfig } from "@/config/site";
import { speakers, team } from "@/content/community";
import { communityStats, flagships, hackerReviews, places } from "@/content/story";
import { indiaMap } from "@/lib/maps";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "About us",
  description:
    "Geek Room began in 2023 as a WhatsApp group at MSIT. Today it's a global community of 150K+ builders with 20+ campus chapters, 80+ events and builders from 500+ companies.",
  path: "/about-us",
  eyebrow: "About",
});

const socialLink =
  "text-subtle hover:text-paper hover:bg-ink-3 grid size-7 place-items-center rounded-full transition-colors";

export default function AboutPage() {
  const map = indiaMap(places.map((p) => [p.lon, p.lat] as const));

  return (
    <>
      {/* Hero */}
      <section className="pt-32 sm:pt-40">
        <Container className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
          <div>
            <p className="eyebrow animate-fade-up">Since 2023</p>
            <h1 className="font-display text-paper animate-fade-up mt-4 text-[clamp(2.6rem,5.6vw,4.6rem)] leading-[1] font-semibold tracking-[-0.05em] text-balance [animation-delay:80ms]">
              From a group chat to <span className="text-gradient">150K+ builders.</span>
            </h1>
            <p className="text-muted animate-fade-up mt-5 max-w-xl text-lg leading-relaxed text-pretty [animation-delay:160ms]">
              What began as a WhatsApp group at MSIT is now a global builder community, where
              developers, founders and companies come to hack, ship and meet the people building the
              industry.
            </p>
            <div className="animate-fade-up mt-8 flex flex-wrap gap-3 [animation-delay:240ms]">
              <ButtonLink href={siteConfig.communityUrl} external variant="accent" size="lg">
                Join the community <ArrowRight className="size-4" />
              </ButtonLink>
              <ButtonLink href="/hackathons" variant="ghost" size="lg">
                See events
              </ButtonLink>
            </div>
          </div>
          <div className="animate-fade-up [animation-delay:200ms]">
            <GrowthCurve />
          </div>
        </Container>

        <Container className="mt-14">
          <dl className="surface grid grid-cols-2 gap-px overflow-hidden rounded-[24px] lg:grid-cols-4">
            {communityStats.map((s) => (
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

      {/* Story */}
      <section id="story" className="pt-24 sm:pt-32">
        <Container>
          <SectionHeading
            eyebrow="The story so far"
            title="Three years,"
            highlight="one room at a time."
          />
          <div className="mt-10">
            <StoryTimeline />
          </div>
        </Container>
      </section>

      {/* Chapters */}
      <section id="chapters" className="pt-24 sm:pt-32">
        <Container>
          <SectionHeading
            eyebrow="Where we build"
            title="Online everywhere."
            highlight="On the ground across India."
          />
          <div className="mt-10">
            <ChapterMap map={map} />
          </div>
        </Container>
      </section>

      {/* Flagships */}
      <section className="pt-24 sm:pt-32">
        <Container>
          <SectionHeading
            eyebrow="Flagships"
            title="The events"
            highlight="builders come back for."
          />
          <ul className="mt-10 grid grid-cols-2 gap-3 lg:grid-cols-3">
            {flagships.map((f) => (
              <li key={f.name}>
                <article className="group relative h-full min-h-[200px] overflow-hidden rounded-[24px] sm:min-h-[240px]">
                  <Image
                    src={f.image}
                    alt={f.name}
                    fill
                    sizes="(min-width: 1024px) 400px, 50vw"
                    className="object-cover transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.06]"
                  />
                  <div className="absolute inset-0 bg-[linear-gradient(to_top,rgb(0_0_0/0.92),rgb(0_0_0/0.55)_45%,rgb(0_0_0/0.1))]" />
                  <div className="absolute inset-x-4 bottom-4 text-white">
                    <p className="text-[12px] font-semibold text-[#ffb07a]">{f.stat}</p>
                    <p className="mt-1 text-xl font-semibold tracking-tight">{f.name}</p>
                    <p className="text-[12.5px] text-white/70">{f.line}</p>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* Team */}
      <section id="team" className="pt-24 sm:pt-32">
        <Container>
          <SectionHeading eyebrow="The team" title="The people behind" highlight="the room." />
          <ul className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {team.map((m) => (
              <li key={m.name} className="group reveal">
                <div className="bg-ink-3 relative aspect-[4/5] overflow-hidden rounded-[24px]">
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

          {/* Speakers, compact. */}
          <div className="surface mt-10 flex flex-col gap-5 rounded-[24px] p-6 sm:flex-row sm:items-center">
            <div className="flex -space-x-3">
              {speakers.map((sp) => (
                <Image
                  key={sp.name}
                  src={sp.photo}
                  alt={sp.name}
                  width={52}
                  height={52}
                  className="border-ink-2 size-13 rounded-full border-2 object-cover"
                />
              ))}
            </div>
            <p className="text-muted text-[15px]">
              <span className="text-paper font-semibold">35+ speakers and mentors</span> so far:
              engineers, founders and data scientists who&apos;ve given talks and mentored at Geek
              Room.
            </p>
          </div>
        </Container>
      </section>

      {/* Reviews */}
      <section className="pt-24 pb-8 sm:pt-32">
        <Container>
          <SectionHeading eyebrow="Reviews" title="What hackers" highlight="tell us." />
        </Container>
        <div className="mt-10">
          <Marquee duration={40} gap="1rem">
            {[...hackerReviews, ...hackerReviews].map((r, i) => (
              <li key={i} className="surface w-[340px] shrink-0 rounded-[24px] p-6">
                <p className="text-paper text-[15.5px] leading-relaxed">&ldquo;{r.quote}&rdquo;</p>
                <p className="text-subtle mt-4 text-[13px] font-medium">{r.who}</p>
              </li>
            ))}
          </Marquee>
        </div>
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
