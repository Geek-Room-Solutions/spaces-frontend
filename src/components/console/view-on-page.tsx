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
      className="text-orange inline-flex items-center gap-1 text-xs"
    >
      {hackathon.status === "published" ? "View on page" : "Preview"}{" "}
      <ArrowUpRight className="size-3" />
    </Link>
  );
}
