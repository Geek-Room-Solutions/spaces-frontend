import { Eye } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { HackathonView } from "@/components/hackathon/hackathon-view";
import { partnerLanding } from "@/components/partner-landing";
import { getProgramPreview } from "@/lib/api/programs";
import { requireSession } from "@/lib/auth";
import { consolePath } from "@/lib/routes";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Preview", robots: { index: false } };

/** Draft preview for the hackathon's team; renders exactly what the public page will. */
export default async function PreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireSession(`/preview/${id}`);
  // 404 without console access to this hackathon (org member, collaborator, platform admin).
  const preview = await getProgramPreview(id);
  if (!preview) notFound();
  const { program, people, winners } = preview;
  const Landing = partnerLanding(program.slug);

  return (
    <>
      <div className="bg-orange fixed inset-x-3 bottom-3 z-50 mx-auto flex max-w-2xl flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-[20px] px-4 py-3 text-center text-sm font-medium text-white shadow-[0_16px_40px_-12px_var(--gr-orange)]">
        <Eye className="size-4 shrink-0" /> Preview of a {program.status} hackathon. Only your team
        can see this.
        <Link
          href={consolePath(preview.organizationId, id)}
          className="rounded-full bg-white px-3 py-1 text-[13px] font-semibold text-black"
        >
          Back to console
        </Link>
      </div>
      {Landing ? (
        <div data-doomsday-exempt="">
          <Landing program={program} more={[]} preview people={people} winners={winners} />
        </div>
      ) : (
        <HackathonView program={program} more={[]} preview people={people} winners={winners} />
      )}
    </>
  );
}
