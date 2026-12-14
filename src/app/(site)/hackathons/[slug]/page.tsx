import type { Metadata } from "next";
import { aboutPlainText } from "@/components/hackathon/about-text";
import { notFound } from "next/navigation";

import { HackathonView } from "@/components/hackathon/hackathon-view";
import { ViewBeacon } from "@/components/hackathon/view-beacon";
import { partnerLanding } from "@/components/partner-landing";
import { getProgramPage } from "@/lib/api/programs";
import { pageMetadata } from "@/lib/seo";

type Params = { slug: string };

// Rebuilt whenever the organizer or a registration changes it; the timer covers deadlines.
// Keep equal to PROGRAM_PAGE_REVALIDATE (the API read is cached for the same time).
export const revalidate = 600;

export async function generateStaticParams(): Promise<Params[]> {
  // Build an environment-independent image; published pages are generated on first request.
  return [];
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const program = (await getProgramPage(slug))?.program;
  if (!program) return {};
  const about = aboutPlainText(program.overview);
  const description = [program.tagline, about.length > 200 ? `${about.slice(0, 197)}…` : about]
    .filter(Boolean)
    // A tagline that already ends in punctuation shouldn't get a second full stop.
    .map((part, i, all) => (i < all.length - 1 && !/[.!?…]$/.test(part) ? `${part}.` : part))
    .join(" ");
  return pageMetadata({
    title: program.title,
    description,
    path: `/hackathons/${program.slug}`,
    image: program.banner,
  });
}

export default async function HackathonPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const page = await getProgramPage(slug);
  if (!page) notFound();
  // Platform-native programs show the imported baseline plus sign-ups on this platform
  // (computed by the API, together with up to four other programs and the extras).
  const { program, more, winners, people } = page;
  const registrations = page.registrations ?? undefined;
  // Partner events with their own branded landing; every other event uses the standard page.
  const Landing = partnerLanding(program.slug);

  return (
    <>
      <ViewBeacon slug={program.slug} />
      {Landing ? (
        <Landing
          program={program}
          registrations={registrations}
          more={more}
          winners={winners}
          people={people}
        />
      ) : (
        <HackathonView
          program={program}
          registrations={registrations}
          more={more}
          winners={winners}
          people={people}
        />
      )}
    </>
  );
}
