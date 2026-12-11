import { ArrowRight, Megaphone, Sparkles, UserSearch } from "lucide-react";
import type { Metadata } from "next";

import { PartnerWall } from "@/components/companies/partner-wall";
import { Testimonials } from "@/components/home/testimonials";
import { CtaBand } from "@/components/shared/cta-band";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { Marquee } from "@/components/ui/marquee";
import { hostCompanies } from "@/content/partners";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Our partners",
  description:
    "Global AI labs, fintech and developer-tool companies that power Geek Room hackathons, meetups and hiring challenges.",
  path: "/our-partners",
  eyebrow: "Partners",
});

const REASONS = [
  {
    Icon: Megaphone,
    title: "Reach builders where they build",
    text: "Your tools in the hands of 150K+ developers, through tracks, workshops and campaigns.",
  },
  {
    Icon: UserSearch,
    title: "Hire on real work",
    text: "Meet the teams that shipped the best builds, with their code and demos in front of you.",
  },
  {
    Icon: Sparkles,
    title: "Own the room",
    text: "Finales at your office, your engineers on the judging panel, your brand on the stage.",
  },
];

export default function PartnersPage() {
  return (
    <>
      <section className="pt-36 sm:pt-44">
        <Container className="flex flex-col items-center text-center">
          <p className="eyebrow animate-fade-up">Our partners</p>
          <h1 className="font-display text-paper animate-fade-up mt-4 max-w-4xl text-[clamp(2.75rem,7vw,5.5rem)] leading-[0.98] font-semibold tracking-[-0.05em] text-balance [animation-delay:80ms]">
            80+ companies <span className="text-gradient">in the room.</span>
          </h1>
          <p className="text-muted animate-fade-up mt-6 max-w-2xl text-lg leading-relaxed text-pretty [animation-delay:160ms] sm:text-xl">
            AI labs, fintech and developer-tool teams that sponsor tracks, mentor builders and host
            finales at their offices.
          </p>
          <div className="animate-fade-up mt-9 [animation-delay:240ms]">
            <ButtonLink href="/contact-us?topic=partnership" size="lg">
              Become a partner <ArrowRight className="size-4" />
            </ButtonLink>
          </div>
        </Container>

        {/* Offices that have hosted Geek Room finales */}
        <div className="animate-fade-up mt-20 [animation-delay:320ms]">
          <p className="text-subtle mb-6 text-center text-sm font-medium">Finales hosted at</p>
          <Marquee duration={55} gap="3rem">
            {hostCompanies.map((name) => (
              <li
                key={name}
                className="text-paper/70 flex items-center gap-12 text-3xl font-semibold tracking-[-0.04em] whitespace-nowrap sm:text-5xl"
              >
                {name}
                <span className="bg-orange size-2 rounded-full" />
              </li>
            ))}
          </Marquee>
        </div>
      </section>

      <section className="pt-24 sm:pt-32">
        <Container>
          <SectionHeading
            align="center"
            eyebrow="Why partner"
            title="More than"
            highlight="a logo on a banner."
          />
          <ul className="mt-14 grid grid-cols-1 gap-4 md:grid-cols-3">
            {REASONS.map(({ Icon, title, text }) => (
              <li key={title} className="surface reveal rounded-[32px] p-7 sm:p-8">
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

      <section className="pt-24 sm:pt-32">
        <Container>
          <SectionHeading
            align="center"
            eyebrow="Built together"
            title="What we ran"
            highlight="with our partners."
            description="Hover a tile with a dot to see the program behind the logo."
          />
          <PartnerWall className="mt-12" />
          <div className="mt-8 flex justify-center">
            <ButtonLink href="/for-companies#formats" variant="ghost" size="lg">
              See every format <ArrowRight className="size-4" />
            </ButtonLink>
          </div>
        </Container>
      </section>
      <Testimonials />
      <CtaBand title="Your logo," highlight="next to theirs." cta="Become a partner" />
    </>
  );
}
