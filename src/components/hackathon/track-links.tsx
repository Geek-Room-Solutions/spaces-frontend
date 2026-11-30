import { ArrowUpRight, Link2 } from "lucide-react";

import { safeHref } from "@/lib/safe-href";
import { cn } from "@/lib/utils";

/** A track's attached docs (problem statement briefs, Drive folders…) as link chips. */
export function TrackLinks({
  links,
  className,
}: {
  links?: { label: string; url: string }[];
  className?: string;
}) {
  const safe = (links ?? []).flatMap((l) => {
    const href = safeHref(l.url);
    return href ? [{ label: l.label, href }] : [];
  });
  if (!safe.length) return null;
  return (
    <ul className={cn("flex flex-wrap gap-2", className)}>
      {safe.map((l) => (
        <li key={l.href}>
          <a
            href={l.href}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="border-line text-paper hover:border-orange/50 hover:bg-orange-soft inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-medium transition-colors"
          >
            <Link2 className="text-orange size-3.5" aria-hidden="true" />
            {l.label}
            <ArrowUpRight className="text-subtle size-3" aria-hidden="true" />
          </a>
        </li>
      ))}
    </ul>
  );
}
