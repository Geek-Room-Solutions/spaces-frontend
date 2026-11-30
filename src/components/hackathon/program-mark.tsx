import Image from "next/image";

import { initials } from "@/lib/utils";
import type { Program } from "@/types/program";

/**
 * The event's logo tile, beside the title. Falls back to the event's initials when the
 * organizer hasn't uploaded a logo.
 */
export function ProgramMark({ program }: { program: Program }) {
  return (
    <div className="w-fit shrink-0">
      <div className="border-line grid size-16 place-items-center overflow-hidden rounded-[20px] border bg-white shadow-[0_12px_30px_-16px_rgb(0_0_0/0.35)] sm:size-[88px] sm:rounded-[24px]">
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
