import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

/** Opens the matching section of the public page (or the draft preview). */
export function ViewOnPage({
  hackathon,
  section,
}: {
  hackathon: { id: string; slug: string; status: string };
  section?: string;
}) {
  const base =
    hackathon.status === "published" ? `/hackathons/${hackathon.slug}` : `/preview/${hackathon.id}`;
  return (
    <Link
      href={section ? `${base}#${section}` : base}
      target="_blank"
      className="border-line-strong text-paper hover:bg-ink-3 inline-flex min-h-9 items-center gap-1.5 rounded-xl border px-3.5 text-[13px] font-medium transition-colors"
    >
      {hackathon.status === "published" ? "View on page" : "Preview"}
      <ArrowUpRight className="size-3.5" />
    </Link>
  );
}
