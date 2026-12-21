import { ExternalLink, Github, Globe, Presentation, Trophy, Video } from "lucide-react";
import Link from "next/link";

import type { ProjectLink, ShowcaseProject } from "@/lib/api/showcase";

const LINK_ICON = {
  repo: Github,
  demo: Video,
  live: Globe,
  deck: Presentation,
  link: ExternalLink,
};
const LINK_LABEL = {
  repo: "Code",
  demo: "Demo video",
  live: "Live app",
  deck: "Deck",
  link: "Link",
};

export function ProjectLinks({ links, size = "sm" }: { links: ProjectLink[]; size?: "sm" | "md" }) {
  if (!links.length) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {links.map((l) => {
        const Icon = LINK_ICON[l.kind];
        return (
          <a
            key={l.url}
            href={l.url}
            target="_blank"
            rel="noopener noreferrer nofollow ugc"
            className={
              size === "md"
                ? "border-line text-paper hover:bg-ink-3 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm"
                : "border-line text-muted hover:text-paper inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs"
            }
          >
            <Icon className={size === "md" ? "size-4" : "size-3.5"} />
            {l.kind === "link" ? l.label : LINK_LABEL[l.kind]}
          </a>
        );
      })}
    </div>
  );
}

export function PrizeChips({ prizes }: { prizes: string[] }) {
  if (!prizes.length) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {prizes.map((p) => (
        <span
          key={p}
          className="inline-flex items-center gap-1 rounded-full bg-amber-400/15 px-2.5 py-1 text-xs font-medium text-amber-500"
        >
          <Trophy className="size-3.5" /> {p}
        </span>
      ))}
    </div>
  );
}

export function ProjectMembers({ members }: { members: ShowcaseProject["members"] }) {
  if (!members.length) return null;
  return (
    <p className="text-muted text-sm">
      {members.map((m, i) => (
        <span key={`${m.name}-${i}`}>
          {i ? ", " : ""}
          {m.handle ? (
            <Link href={`/@${m.handle}`} className="text-paper hover:underline">
              {m.name}
            </Link>
          ) : (
            m.name
          )}
        </span>
      ))}
    </p>
  );
}
