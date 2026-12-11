"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { useRef, useState } from "react";

import { ProgramCard } from "@/components/programs/program-card";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import type { Program } from "@/types/program";

export function FeaturedPrograms({ programs }: { programs: Program[] }) {
  const track = useRef<HTMLUListElement>(null);
  const [progress, setProgress] = useState(0);

  const scroll = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    const card = el.querySelector("li");
    el.scrollBy({ left: dir * (card ? card.clientWidth + 24 : 320), behavior: "smooth" });
  };

  return (
    <section className="pt-12 pb-24 sm:pt-16 sm:pb-32">
      <Container>
        <SectionHeading
          eyebrow="Programs"
          title="Find your next"
          highlight="hackathon."
          description="Global online hackathons, vibe-a-thons and in-person finales at partner offices. Live programs first, then every edition we've run."
          action={
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous programs"
                onClick={() => scroll(-1)}
                className="bg-ink-3 text-paper hover:bg-ink-4 grid size-11 place-items-center rounded-full transition-[background-color,transform] active:scale-95"
              >
                <ArrowLeft className="size-4" />
              </button>
              <button
                type="button"
                aria-label="Next programs"
                onClick={() => scroll(1)}
                className="bg-ink-3 text-paper hover:bg-ink-4 grid size-11 place-items-center rounded-full transition-[background-color,transform] active:scale-95"
              >
                <ArrowRight className="size-4" />
              </button>
              <ButtonLink href="/hackathons" variant="link" className="ml-3 hidden sm:inline-flex">
                See all <ArrowRight className="size-4" />
              </ButtonLink>
            </div>
          }
        />
      </Container>

      <ul
        ref={track}
        onScroll={(e) => {
          const el = e.currentTarget;
          const max = el.scrollWidth - el.clientWidth;
          setProgress(max > 0 ? el.scrollLeft / max : 0);
        }}
        className="mt-12 flex snap-x snap-mandatory [scrollbar-width:none] gap-5 overflow-x-auto scroll-smooth px-4 pt-2 pb-8 min-[1921px]:mx-auto min-[1921px]:max-w-[1920px] min-[1921px]:[mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)] sm:scroll-px-[max(1.5rem,calc((min(100vw,1920px)-1240px)/2+2rem))] sm:px-[max(1.5rem,calc((min(100vw,1920px)-1240px)/2+2rem))] [&::-webkit-scrollbar]:hidden"
      >
        {programs.map((program, i) => (
          <li key={program.slug} className="w-[82vw] max-w-[360px] shrink-0 snap-start">
            <ProgramCard program={program} priority={i < 2} />
          </li>
        ))}
      </ul>

      <Container>
        <div className="bg-ink-4 mx-auto h-1 max-w-[200px] overflow-hidden rounded-full">
          <span
            className="bg-paper block h-full rounded-full transition-[width] duration-300"
            style={{ width: `${Math.max(12, progress * 100)}%` }}
          />
        </div>
      </Container>
    </section>
  );
}
