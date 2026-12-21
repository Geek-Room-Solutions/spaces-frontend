import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PrizeChips, ProjectLinks, ProjectMembers } from "@/components/hackathon/project-parts";
import { Container } from "@/components/ui/container";
import { getShowcase } from "@/lib/api/showcase";
import { formatNumber } from "@/lib/utils";

export const revalidate = 300;

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const data = await getShowcase(slug);
  if (!data) return { title: "Projects", robots: { index: false } };
  const description = `${data.projects.length} projects built at ${data.program.title}: demos, code and winners.`;
  return {
    title: `Projects from ${data.program.title}`,
    description,
    alternates: { canonical: `/hackathons/${slug}/projects` },
    openGraph: { title: `Projects from ${data.program.title}`, description },
  };
}

/** An event's project showcase: every submitted project after results, winners first. */
export default async function ShowcasePage({ params }: Params) {
  const { slug } = await params;
  const data = await getShowcase(slug);
  if (!data) notFound();
  const { program, projects } = data;

  return (
    <section className="pt-28 pb-24 sm:pt-36">
      <Container>
        <Link
          href={`/hackathons/${slug}`}
          className="text-orange text-sm font-medium hover:underline"
        >
          ← {program.title}
        </Link>
        <h1 className="text-paper mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
          Projects from {program.title}
        </h1>
        <p className="text-muted mt-2">
          {formatNumber(projects.length)} {projects.length === 1 ? "project" : "projects"} built by
          the community. Winners first.
        </p>
        {projects.length ? (
          <ul className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {projects.map((p) => (
              <li key={p.id} className="surface flex flex-col gap-3 rounded-[24px] p-6">
                <PrizeChips prizes={p.prizes} />
                <Link
                  href={`/hackathons/${slug}/projects/${p.id}`}
                  className="text-paper text-lg font-semibold hover:underline"
                >
                  {p.title}
                </Link>
                {p.team ? <p className="text-subtle text-xs">Team {p.team}</p> : null}
                {p.problem || p.track ? (
                  <p className="text-orange text-xs font-medium">{p.problem || p.track}</p>
                ) : null}
                {p.description ? (
                  <p className="text-muted line-clamp-3 text-sm">{p.description}</p>
                ) : null}
                <div className="mt-auto space-y-3 pt-2">
                  <ProjectMembers members={p.members} />
                  <ProjectLinks links={p.links} />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="surface text-muted mt-8 rounded-[24px] p-6">No projects to show yet.</p>
        )}
      </Container>
    </section>
  );
}
