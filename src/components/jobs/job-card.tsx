import { ArrowUpRight, Briefcase, Clock, Globe2, MapPin, Wallet } from "lucide-react";

import { JOB_CATEGORIES, JOB_LEVELS, type Job } from "@/lib/api/jobs";

const SOURCE: Record<string, string> = { greenhouse: "Greenhouse", lever: "Lever", ashby: "Ashby" };

/** "3d ago", "2w ago", "Today". */
function ago(iso: string | undefined, now: number) {
  if (!iso) return null;
  const days = Math.floor((now - Date.parse(iso)) / 86_400_000);
  if (days < 1) return "Today";
  if (days < 7) return `${days}d ago`;
  if (days < 60) return `${Math.floor(days / 7)}w ago`;
  return `${Math.floor(days / 30)}mo ago`;
}

/** A compact pay range: "₹18L–30L / yr", "$120K–160K / yr". */
function pay(s: NonNullable<Job["salary"]>) {
  const symbol = { INR: "₹", USD: "$", EUR: "€", GBP: "£", SGD: "S$", CAD: "C$", AUD: "A$" }[
    s.currency
  ];
  const fmt = (n: number) => {
    if (s.currency === "INR" && n >= 100_000) return `${+(n / 100_000).toFixed(1)}L`;
    if (n >= 1_000_000) return `${+(n / 1_000_000).toFixed(1)}M`;
    if (n >= 1_000) return `${Math.round(n / 1_000)}K`;
    return String(n);
  };
  const range = s.min && s.min !== s.max ? `${fmt(s.min)}–${fmt(s.max)}` : fmt(s.max);
  const unit = { year: "yr", month: "mo", week: "wk", hour: "hr" }[s.interval] ?? "yr";
  return `${symbol ?? `${s.currency} `}${range} / ${unit}`;
}

/** The first one or two places a posting lists, without repeats. */
function place(location: string) {
  const parts = [
    ...new Set(
      location
        .split(" · ")
        .map((p) => p.trim())
        .filter(Boolean),
    ),
  ];
  return parts.slice(0, 2).join(" · ") + (parts.length > 2 ? ` +${parts.length - 2}` : "");
}

export function JobCard({ job, now }: { job: Job; now: number }) {
  const level = JOB_LEVELS.find((l) => l.value === job.level)?.label;
  const category = JOB_CATEGORIES.find((c) => c.value === job.category)?.label;
  const posted = ago(job.postedAt, now);
  return (
    <article className="surface group flex h-full flex-col rounded-[24px] p-5 transition-transform duration-300 hover:-translate-y-0.5">
      <div className="flex items-center gap-3">
        {job.company.logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={job.company.logo}
            alt=""
            className="bg-paper size-10 rounded-xl object-contain p-1"
          />
        ) : (
          <span className="bg-orange-soft text-orange grid size-10 shrink-0 place-items-center rounded-xl text-base font-bold">
            {job.company.name.charAt(0)}
          </span>
        )}
        <div className="min-w-0">
          <p className="text-paper truncate text-sm font-semibold">{job.company.name}</p>
          <p className="text-subtle truncate text-xs">
            {category}
            {job.team ? ` · ${job.team}` : ""}
          </p>
        </div>
      </div>

      <h3 className="text-paper mt-4 line-clamp-2 text-[17px] leading-snug font-semibold tracking-[-0.02em]">
        {job.title}
      </h3>

      <ul className="text-muted mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[13px]">
        <li className="flex min-w-0 items-center gap-1.5">
          <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{place(job.location)}</span>
        </li>
        {job.remote ? (
          <li className="flex items-center gap-1.5">
            <Globe2 className="size-3.5" aria-hidden="true" /> Remote
          </li>
        ) : null}
        {level ? (
          <li className="flex items-center gap-1.5">
            <Briefcase className="size-3.5" aria-hidden="true" /> {level}
          </li>
        ) : null}
        {posted ? (
          <li className="flex items-center gap-1.5">
            <Clock className="size-3.5" aria-hidden="true" /> {posted}
          </li>
        ) : null}
      </ul>

      {job.salary ? (
        <p className="text-paper mt-3 flex items-center gap-1.5 text-sm font-semibold">
          <Wallet className="text-orange size-4" aria-hidden="true" /> {pay(job.salary)}
        </p>
      ) : null}

      <div className="mt-auto flex items-center justify-between gap-3 pt-5">
        <span className="text-subtle text-[11px]">
          via {SOURCE[job.company.source] ?? job.company.source}
        </span>
        <a
          href={job.url}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="bg-paper text-ink hover:bg-orange inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold transition-colors hover:text-white"
          aria-label={`Apply for ${job.title} at ${job.company.name} (opens ${job.company.name}'s site)`}
        >
          Apply <ArrowUpRight className="size-3.5" aria-hidden="true" />
        </a>
      </div>
    </article>
  );
}
