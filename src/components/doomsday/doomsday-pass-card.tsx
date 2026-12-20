"use client";

import { Radiation } from "lucide-react";
import { useEffect, useState } from "react";

import {
  DOOMSDAY_PASSES,
  doomsdayActive,
  doomsdayPassFilename,
  doomsdayShareText,
} from "@/lib/doomsday";

import { DoomsdayPassButtons, DoomsdayPassPreview } from "./doomsday-pass-view";
import { useDoomsdayPass } from "./use-doomsday-pass";

/** Overview card with the holder's Doomsday pass, for the events in DOOMSDAY_PASSES while the edition runs. */
export function DoomsdayPassCard({
  slug,
  title,
  holder,
}: {
  slug: string;
  title: string;
  holder: string;
}) {
  const [active, setActive] = useState(false);
  useEffect(() => setActive(doomsdayActive()), []);
  const eligible = active && !!DOOMSDAY_PASSES[slug];
  const { state, retry } = useDoomsdayPass(slug, eligible);
  if (!eligible) return null;

  const page = `https://spaces.geekroom.co.in/hackathons/${slug}`;
  const text = doomsdayShareText(title);
  const share = `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(page)}`;
  // LinkedIn's composer, prefilled; it can't take the image, so the hint below says to attach it.
  const linkedin = `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(
    `${text}\n\nGet yours before 25 December: ${page}\n\n#Doomsday #Hackathon #GeekRoom`,
  )}`;

  return (
    <section
      id="doomsday-pass"
      className="scroll-mt-40 overflow-hidden rounded-[28px] border border-[rgb(46_224_126/0.3)] bg-[rgb(5_12_8/0.6)] p-5 sm:p-6"
    >
      <div className="flex items-center gap-2 text-[12px] font-semibold tracking-[0.2em] text-[#2ee07e] uppercase">
        <Radiation className="size-4" aria-hidden="true" /> Limited edition · until 25 Dec
      </div>
      <h2 className="text-paper mt-2 text-2xl font-bold">Your Doomsday pass</h2>
      <p className="text-muted mt-1 text-sm">
        Free for every registered participant, with your name and {title}. Download it and share it
        before it&apos;s gone.
      </p>
      <DoomsdayPassPreview
        state={state}
        retry={retry}
        alt={`Doomsday pass for ${title}${holder ? `, issued to ${holder}` : ""}`}
        className="mt-4"
      />
      <div className="mt-4 flex flex-wrap gap-2">
        <DoomsdayPassButtons
          state={state}
          filename={doomsdayPassFilename(title, holder)}
          shareText={`${text} ${page}`}
        />
        <a
          href={share}
          target="_blank"
          rel="noreferrer"
          className="text-paper border-line-strong inline-flex items-center rounded-full border px-4 py-2 text-sm font-semibold"
        >
          Share on X
        </a>
        <a
          href={linkedin}
          target="_blank"
          rel="noreferrer"
          className="text-paper border-line-strong inline-flex items-center rounded-full border px-4 py-2 text-sm font-semibold"
        >
          Share on LinkedIn
        </a>
      </div>
      <p className="text-subtle mt-3 text-xs">
        Posting on X or LinkedIn? Download your pass first, then attach the image to your post.
      </p>
    </section>
  );
}
