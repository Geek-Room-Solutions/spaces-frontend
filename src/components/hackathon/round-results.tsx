import { Trophy } from "lucide-react";

import type { PublicRoundResults } from "@/content/round-results";

/**
 * A round's public results on the event page: who advances, alphabetically, with no ranks or
 * scores. Each team sees its own rank, scores and certificate in its dashboard.
 */
export function RoundResults({ results, slug }: { results: PublicRoundResults; slug: string }) {
  return (
    <div className="space-y-5">
      <p className="text-muted text-[15px] leading-relaxed">
        These {results.advancing.length} teams go through to the {results.next.title.toLowerCase()}{" "}
        on {results.next.date}. Participants: open your{" "}
        <a
          href={`/dashboard/${encodeURIComponent(slug)}?tab=submissions`}
          className="text-orange underline underline-offset-4"
        >
          dashboard
        </a>{" "}
        to see your team&apos;s rank and scores, and download your certificate.
      </p>
      <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {results.advancing.map((t) => (
          <li
            key={`${t.team}-${t.project}`}
            className="bg-ink-3/60 flex items-center gap-3 rounded-2xl p-3.5"
          >
            <span className="bg-orange/15 text-orange grid size-9 shrink-0 place-items-center rounded-xl">
              <Trophy className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="text-paper truncate font-semibold tracking-tight">{t.team}</p>
              <p className="text-muted truncate text-[12.5px]">{t.project}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
