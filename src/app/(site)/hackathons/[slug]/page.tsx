import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { HackathonView } from "@/components/hackathon/hackathon-view";
import { ViewBeacon } from "@/components/hackathon/view-beacon";
import { partnerLanding } from "@/components/partner-landing";
import { getProgramPage } from "@/lib/api/programs";
import { seoDescription, seoTitle } from "@/lib/program-facts";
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
  // Title and description carry the facts people search with (kind, format, dates, cost).
  return pageMetadata({
    title: seoTitle(program),
    description: seoDescription(program),
    path: `/hackathons/${program.slug}`,
    image: program.banner,
    markdown: `/hackathons/${program.slug}.md`,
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
        // Sponsor-branded landings keep their own look during themed editions.
        <div data-doomsday-exempt="">
          <Landing
            program={program}
            registrations={registrations}
            more={more}
            winners={winners}
            people={people}
          />
        </div>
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
