import { ArrowUpRight, Users } from "lucide-react";
import { BannerImage } from "@/components/ui/banner-image";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { formatLongRange } from "@/lib/dates";
import { formatNumber } from "@/lib/utils";

const REVIEW = {
  pending: { tone: "teal", label: "In review" },
  changes_requested: { tone: "orange", label: "Changes requested" },
  rejected: { tone: "orange", label: "Not approved" },
} as const;

const STATUS = {
  draft: { tone: "neutral", label: "Draft" },
  live: { tone: "success", label: "Live" },
  ended: { tone: "neutral", label: "Ended" },
  archived: { tone: "neutral", label: "Archived" },
} as const;

export function ConsoleHackathonCard({
  href,
  h,
  note,
}: {
  href: string;
  h: {
    title: string;
    banner: string;
    status: "draft" | "published" | "archived";
    /** Platform review; shown on drafts that are in or out of review. */
    review?: "not_submitted" | "pending" | "changes_requested" | "approved" | "rejected";
    mode: string;
    startDate: Date;
    endDate: Date;
    registrations?: number;
    orgName?: string;
  };
  /** Replaces the registrations line, e.g. a judge's progress. */
  note?: string;
}) {
  const status =
    STATUS[h.status === "published" ? (h.endDate < new Date() ? "ended" : "live") : h.status];
  return (
    <Link
      href={href}
      className="group border-line bg-ink-2 hover:border-line-strong hover:bg-ink-3/30 flex h-full flex-col overflow-hidden rounded-xl border transition-colors"
    >
      <span className="bg-ink-3 relative block aspect-[16/7]">
        <BannerImage src={h.banner} sizes="(min-width: 1024px) 360px, 100vw" />
        <span className="absolute top-2.5 left-2.5 flex gap-1.5">
          <Badge tone={status.tone} className="bg-ink/85 backdrop-blur">
            {status.label}
          </Badge>
          {h.status === "draft" && h.review && h.review in REVIEW ? (
            <Badge
              tone={REVIEW[h.review as keyof typeof REVIEW].tone}
              className="bg-ink/85 backdrop-blur"
            >
              {REVIEW[h.review as keyof typeof REVIEW].label}
            </Badge>
          ) : null}
          <Badge className="bg-ink/85 capitalize backdrop-blur">{h.mode}</Badge>
        </span>
      </span>
      <span className="flex flex-1 flex-col p-4">
        {h.orgName ? <span className="text-subtle text-xs font-medium">{h.orgName}</span> : null}
        <span className="text-paper flex items-start justify-between gap-3 text-[15px] font-semibold">
          {h.title}
          <ArrowUpRight className="text-subtle group-hover:text-paper mt-0.5 size-4 shrink-0" />
        </span>
        <span className="text-muted mt-1 text-xs">
          {formatLongRange(h.startDate.toISOString(), h.endDate.toISOString())}
        </span>
        {note ? (
          <span className="text-orange mt-auto pt-3 text-xs">{note}</span>
        ) : h.registrations !== undefined ? (
          <span className="text-subtle mt-auto flex items-center gap-1.5 pt-3 text-xs tabular-nums">
            <Users className="size-3.5" /> {formatNumber(h.registrations)} registered
          </span>
        ) : null}
      </span>
    </Link>
  );
}
