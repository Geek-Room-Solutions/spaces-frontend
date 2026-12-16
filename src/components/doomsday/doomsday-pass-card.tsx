"use client";

import { Download, Radiation } from "lucide-react";
import { useEffect, useState } from "react";

import { DOOMSDAY_PASSES, doomsdayActive } from "@/lib/doomsday";

/** Overview card with the holder's Doomsday pass, for the events in DOOMSDAY_PASSES while the edition runs. */
export function DoomsdayPassCard({ slug, title }: { slug: string; title: string }) {
  const [active, setActive] = useState(false);
  useEffect(() => setActive(doomsdayActive()), []);
  if (!active || !DOOMSDAY_PASSES[slug]) return null;

  const src = `/dashboard/${encodeURIComponent(slug)}/doomsday-pass`;
  const page = `https://spaces.geekroom.co.in/hackathons/${slug}`;
  const text = `Got my limited-edition Doomsday pass for ${title} on Spaces by Geek Room. Building before the clock runs out.`;
  const share = `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(page)}`;
  // LinkedIn's composer, prefilled; it can't take the image, so the hint below says to attach it.
  const linkedin = `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(
    `${text}\n\nGet yours before 25 December: ${page}\n\n#Doomsday #Hackathon #GeekRoom`,
  )}`;

  return (
    <section className="overflow-hidden rounded-[28px] border border-[rgb(46_224_126/0.3)] bg-[rgb(5_12_8/0.6)] p-5 sm:p-6">
      <div className="flex items-center gap-2 text-[12px] font-semibold tracking-[0.2em] text-[#2ee07e] uppercase">
        <Radiation className="size-4" aria-hidden="true" /> Limited edition · until 25 Dec
      </div>
      <h2 className="text-paper mt-2 text-2xl font-bold">Your Doomsday pass</h2>
      <p className="text-muted mt-1 text-sm">
        Free for every registered participant, with your name and {title}. Download it and share it
        before it&apos;s gone.
      </p>
      {/* eslint-disable-next-line @next/next/no-img-element -- a per-user PNG from our own route */}
      <img
        src={src}
        alt={`Doomsday pass for ${title}`}
        width={1200}
        height={675}
        className="mt-4 aspect-[16/9] w-full rounded-2xl border border-[rgb(46_224_126/0.2)] bg-black/40"
      />
      <div className="mt-4 flex flex-wrap gap-2">
        <a
          href={`${src}?download=1`}
          className="inline-flex items-center gap-2 rounded-full bg-[#2ee07e] px-4 py-2 text-sm font-semibold text-[#03140a]"
        >
          <Download className="size-4" /> Download
        </a>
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
        Download your pass first, then attach the image to your post.
      </p>
    </section>
  );
}
