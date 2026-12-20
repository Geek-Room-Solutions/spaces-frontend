"use client";

import { ArrowRight, Radiation } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import {
  DOOMSDAY_PASSES,
  doomsdayActive,
  doomsdayPassFilename,
  doomsdayShareText,
} from "@/lib/doomsday";

import { DoomsdayPassButtons, DoomsdayPassPreview } from "./doomsday-pass-view";
import { useDoomsdayPass } from "./use-doomsday-pass";

/** Where the site-wide "Get your pass" button lands on My Programs. */
export const MY_PASSES_ANCHOR = "doomsday-passes";

function PassTile({ slug, title, holder }: { slug: string; title: string; holder: string }) {
  const { state, retry } = useDoomsdayPass(slug, true);
  return (
    <li className="flex flex-col gap-3 rounded-2xl border border-[rgb(46_224_126/0.2)] bg-black/20 p-3">
      <DoomsdayPassPreview
        state={state}
        retry={retry}
        alt={`Doomsday pass for ${title}${holder ? `, issued to ${holder}` : ""}`}
        className="rounded-xl"
      />
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <p className="text-paper min-w-0 truncate font-semibold">{title}</p>
        <Link
          href={`/dashboard/${encodeURIComponent(slug)}`}
          className="text-subtle hover:text-paper inline-flex items-center gap-1 text-xs font-medium"
        >
          Program dashboard <ArrowRight className="size-3.5" />
        </Link>
      </div>
      <div className="flex flex-wrap gap-2 px-1 pb-1">
        <DoomsdayPassButtons
          state={state}
          filename={doomsdayPassFilename(title, holder)}
          shareText={`${doomsdayShareText(title)} https://spaces.geekroom.co.in/hackathons/${slug}`}
          size="sm"
        />
      </div>
    </li>
  );
}

/**
 * My Programs' Doomsday section while the edition runs: the holder's passes, one per eligible
 * registration, ready to download; or, with none yet, the events that come with one.
 */
export function MyDoomsdayPasses({
  passes,
  holder,
}: {
  passes: { slug: string; title: string }[];
  holder: string;
}) {
  const [active, setActive] = useState(false);
  useEffect(() => setActive(doomsdayActive()), []);

  // The section mounts after hydration, so a #doomsday-passes link can't scroll to it by itself.
  useEffect(() => {
    if (active && window.location.hash === `#${MY_PASSES_ANCHOR}`)
      document.getElementById(MY_PASSES_ANCHOR)?.scrollIntoView({ block: "start" });
  }, [active]);

  if (!active) return null;
  const owned = passes.filter((p) => DOOMSDAY_PASSES[p.slug]);
  const others = Object.entries(DOOMSDAY_PASSES).filter(
    ([slug]) => !owned.some((p) => p.slug === slug),
  );

  return (
    <section
      id={MY_PASSES_ANCHOR}
      className="mt-10 scroll-mt-32 rounded-[28px] border border-[rgb(46_224_126/0.3)] bg-[rgb(5_12_8/0.6)] p-5 sm:p-6"
    >
      <div className="flex items-center gap-2 text-[12px] font-semibold tracking-[0.2em] text-[#2ee07e] uppercase">
        <Radiation className="size-4" aria-hidden="true" /> Limited edition · until 25 Dec
      </div>
      <h2 className="text-paper mt-2 text-2xl font-bold">
        {owned.length > 1 ? "Your Doomsday passes" : "Your Doomsday pass"}
      </h2>
      <p className="text-muted mt-1 text-sm">
        {owned.length
          ? `Issued in your name, free for registered participants. Download ${owned.length > 1 ? "them" : "it"} before the edition ends on 25 December.`
          : "Register for one of these hackathons and your pass, with your name on it, appears here. Free, until 25 December."}
      </p>

      {owned.length ? (
        <ul className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {owned.map((p) => (
            <PassTile key={p.slug} slug={p.slug} title={p.title} holder={holder} />
          ))}
        </ul>
      ) : null}

      {others.length ? (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {owned.length ? (
            <span className="text-subtle mr-1 text-xs">Also with a pass:</span>
          ) : null}
          {others.map(([slug, p]) => (
            <Link
              key={slug}
              href={`/hackathons/${slug}`}
              className="text-paper border-line-strong inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition-colors hover:border-[rgb(46_224_126/0.5)]"
            >
              <span className="size-2 rounded-full" style={{ backgroundColor: p.accent }} />
              {p.title}
              <ArrowRight className="size-3.5" />
            </Link>
          ))}
        </div>
      ) : null}
    </section>
  );
}
