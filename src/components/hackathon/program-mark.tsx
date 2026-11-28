import Image from "next/image";

import { initials } from "@/lib/utils";
import type { Program } from "@/types/program";

/**
 * The event's logo tile, lifted onto the bottom edge of the cover. Falls back to the
 * event's initials when the organizer hasn't uploaded a logo.
 */
export function ProgramMark({ program }: { program: Program }) {
  return (
    <div className="animate-fade-up relative z-10 -mt-10 ml-4 w-fit [animation-delay:100ms] sm:-mt-12 sm:ml-6">
      <div className="border-ink grid size-20 place-items-center overflow-hidden rounded-[24px] border-4 bg-white shadow-[0_18px_40px_-18px_rgb(0_0_0/0.45)] sm:size-24 sm:rounded-[28px]">
        {program.logo ? (
          <Image
            src={program.logo}
            alt={`${program.title} logo`}
            width={96}
            height={96}
            className="size-full object-contain p-2"
          />
        ) : (
          <span
            aria-hidden="true"
            className="grid size-full place-items-center bg-[linear-gradient(140deg,var(--gr-orange),#ff9d5c)] text-2xl font-semibold tracking-[-0.04em] text-white sm:text-3xl"
          >
            {initials(program.title)}
          </span>
        )}
      </div>
    </div>
  );
}
