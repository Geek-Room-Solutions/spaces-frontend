import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PrizeChips, ProjectLinks, ProjectMembers } from "@/components/hackathon/project-parts";
import { Container } from "@/components/ui/container";
import { getShowcaseProject } from "@/lib/api/showcase";

export const revalidate = 300;

type Params = { params: Promise<{ slug: string; id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug, id } = await params;
  const data = await getShowcaseProject(slug, id);
  if (!data) return { title: "Project", robots: { index: false } };
  const { project: p, program } = data;
  const description = p.description?.slice(0, 160) || `${p.title}, built at ${program.title}.`;
  return {
    title: `${p.title} · ${program.title}`,
    description,
    alternates: { canonical: `/hackathons/${slug}/projects/${id}` },
    openGraph: { title: p.title, description },
  };
}

/** One project from an event's showcase. */
export default async function ProjectPage({ params }: Params) {
  const { slug, id } = await params;
  const data = await getShowcaseProject(slug, id);
  if (!data) notFound();
  const { project: p, program } = data;

  return (
    <section className="pt-28 pb-24 sm:pt-36">
      <Container className="max-w-3xl">
        <Link
          href={`/hackathons/${slug}/projects`}
          className="text-orange text-sm font-medium hover:underline"
        >
          ← All projects from {program.title}
        </Link>
        <div className="surface mt-4 space-y-5 rounded-[32px] p-7 sm:p-9">
          <PrizeChips prizes={p.prizes} />
          <div>
            <h1 className="text-paper text-3xl font-semibold tracking-tight sm:text-4xl">
              {p.title}
            </h1>
            {p.team ? <p className="text-subtle mt-1 text-sm">by team {p.team}</p> : null}
          </div>
          {p.problem || p.track ? (
            <p className="text-orange text-sm font-medium">{p.problem || p.track}</p>
          ) : null}
          {p.description ? (
            <p className="text-paper leading-relaxed whitespace-pre-line">{p.description}</p>
          ) : null}
          <ProjectLinks links={p.links} size="md" />
          {p.members.length ? (
            <div>
              <p className="text-subtle mb-1 text-xs tracking-wide uppercase">Built by</p>
              <ProjectMembers members={p.members} />
            </div>
          ) : null}
        </div>
        <p className="text-subtle mt-6 text-xs">
          Built at{" "}
          <Link href={`/hackathons/${slug}`} className="hover:underline">
            {program.title}
          </Link>
          . Teams can hide their project from their event dashboard.
        </p>
      </Container>
    </section>
  );
}
