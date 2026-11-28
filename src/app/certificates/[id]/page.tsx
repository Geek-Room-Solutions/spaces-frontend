import { ArrowLeft, BadgeCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { CertificateSheet } from "@/components/certificates/certificate-sheet";
import { PrintButton } from "@/components/certificates/print-button";
import { getCertificate } from "@/lib/api/certificates";

export const dynamic = "force-dynamic";

type Params = { id: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const c = await getCertificate((await params).id);
  return {
    // Unissued certificates are only visible to the organizers, so don't name anyone.
    title: c?.issued ? `${c.name} · ${c.hackathon.title} certificate` : "Certificate",
    robots: { index: false, follow: false },
  };
}

/**
 * Public, verifiable certificate. Issued ones are open to anyone with the link (that's the
 * verification); before issue only the hackathon's team can preview.
 */
export default async function CertificatePage({ params }: { params: Promise<Params> }) {
  // The API answers 404 for unissued certificates unless the visitor is on the hackathon's team.
  const c = await getCertificate((await params).id);
  if (!c) notFound();
  const preview = !c.issued;

  return (
    <main className="bg-ink min-h-dvh px-4 py-10 sm:px-8 print:bg-white print:p-0">
      <div className="mx-auto mb-6 flex max-w-[1100px] flex-wrap items-center justify-between gap-4 print:hidden">
        <Link
          href={`/hackathons/${c.hackathon.slug}`}
          className="text-muted hover:text-orange inline-flex items-center gap-2 text-sm"
        >
          <ArrowLeft className="size-4" /> {c.hackathon.title}
        </Link>
        {preview ? (
          <p className="bg-orange-soft text-orange rounded-full px-3 py-1.5 text-xs">
            Preview — {c.eligible ? "not issued yet" : "this builder isn't eligible"}. Only your
            team can see this.
          </p>
        ) : (
          <p className="text-success flex items-center gap-1.5 text-sm">
            <BadgeCheck className="size-4" /> Verified certificate issued by {c.hackathon.organizer}
          </p>
        )}
        <PrintButton />
      </div>
      <CertificateSheet c={c} />
    </main>
  );
}
