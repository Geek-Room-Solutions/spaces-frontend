import { ArrowRight } from "lucide-react";

import { LogoMark } from "@/components/brand/logo";
import { HeroSpotlight } from "@/components/home/hero-spotlight";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { siteConfig } from "@/config/site";
import type { Spotlight } from "@/lib/homepage";

export function Hero({
  spotlights,
}: {
  /** Events under the headline, each with its floating facts; set in the homepage CMS. */
  spotlights: Spotlight[];
}) {
  return (
    <section className="relative pt-36 sm:pt-44">
      <Container className="flex flex-col items-center text-center">
        <h1 className="font-display text-paper flex flex-col items-center">
          {/* Brand badge: the product name, presented rather than shouted. Part of the h1 for search. */}
          <span className="animate-fade-up">
            <span className="brand-badge inline-flex items-center gap-2.5 rounded-full py-2 pr-4 pl-2.5 text-[15px] leading-none font-normal tracking-[-0.01em] sm:text-base">
              <span className="dark bg-ink-3 grid size-7 place-items-center rounded-full">
                <LogoMark className="h-3.5" />
              </span>
              <span className="text-paper font-semibold tracking-[-0.02em]">{siteConfig.name}</span>
              <span aria-hidden="true" className="bg-line-strong h-4 w-px" />
              <span className="text-subtle">
                <span className="sr-only"> </span>by {siteConfig.organization}
              </span>
              <span className="sr-only">: </span>
            </span>
          </span>

          <span className="animate-fade-up mt-8 block max-w-5xl text-[clamp(3rem,9vw,7.25rem)] leading-[0.95] font-semibold tracking-[-0.055em] text-balance [animation-delay:80ms]">
            Where builders <span className="text-gradient">ship what&apos;s next.</span>
          </span>
        </h1>

        <p className="text-muted animate-fade-up mt-7 max-w-2xl text-lg leading-relaxed tracking-[-0.01em] text-pretty [animation-delay:160ms] sm:text-xl">
          Geek Space is Geek Room&apos;s home for hackathons, meetups, workshops, sessions and
          hiring challenges. One account for every event, individually or with your team.
        </p>

        <div className="animate-fade-up mt-10 flex flex-wrap justify-center gap-3 [animation-delay:240ms]">
          <ButtonLink href="/hackathons" size="lg">
            Explore events <ArrowRight className="size-4" />
          </ButtonLink>
          <ButtonLink href="/host" variant="ghost" size="lg">
            Host a hackathon
          </ButtonLink>
        </div>
      </Container>

      {spotlights.length ? (
        <Container className="animate-fade-up mt-16 [animation-delay:360ms] sm:mt-20">
          <HeroSpotlight spotlights={spotlights} />
        </Container>
      ) : null}
    </section>
  );
}
