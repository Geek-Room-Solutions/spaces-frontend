import {
  Award,
  BadgeCheck,
  Calendar,
  FileCode2,
  Flame,
  Github,
  Globe,
  Linkedin,
  Trophy,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { CopyCode } from "@/components/dashboard/copy-code";
import { Container } from "@/components/ui/container";
import { siteConfig } from "@/config/site";
import { getBuilder, type BuilderEvent } from "@/lib/api/builders";
import { countryName } from "@/lib/countries";
import { formatNumber } from "@/lib/utils";
import { asset } from "@/lib/asset";

export const revalidate = 120;

type Params = { params: Promise<{ handle: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const p = await getBuilder((await params).handle);
  if (!p) return { title: "Builder not found", robots: { index: false } };
  const description =
    p.bio ||
    `${p.name}${p.headline ? `, ${p.headline}` : ""}: ${p.stats.events} events, ${p.stats.projects} projects and ${p.stats.wins} wins on Spaces by Geek Room.`;
  return {
    title: `${p.name} (@${p.handle})`,
    description,
    alternates: { canonical: `/@${p.handle}` },
    openGraph: { title: `${p.name} on Spaces`, description, url: `/@${p.handle}`, type: "profile" },
    // no images here: X then uses the profile's own card (opengraph-image.tsx), not the home card
    twitter: { card: "summary_large_image", title: `${p.name} on Spaces`, description },
  };
}

const BADGE_ICON: Record<string, string> = {
  "first-event": "🎟️",
  regular: "🔁",
  veteran: "🏛️",
  shipper: "🚀",
  prolific: "📦",
  winner: "🏆",
  champion: "👑",
  "team-player": "🤝",
  streak: "🔥",
  judge: "⚖️",
  mentor: "🧭",
};

const monthYear = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { month: "short", year: "numeric" });

function EventCard({ e }: { e: BuilderEvent }) {
  const banner = e.banner.startsWith("http")
    ? e.banner
    : e.banner || asset("/images/home/network.jpg");
  return (
    <li className="surface overflow-hidden rounded-[24px]">
      <Link href={`/hackathons/${e.slug}`} className="block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={banner} alt="" className="aspect-[16/7] w-full object-cover" loading="lazy" />
      </Link>
      <div className="space-y-2 p-5">
        <div className="text-subtle flex flex-wrap items-center gap-2 text-xs">
          <Calendar className="size-3.5" /> {monthYear(e.startDate)}
          {e.role !== "participant" ? (
            <span className="bg-orange-soft text-orange rounded-full px-2 py-0.5 capitalize">
              {e.role}
            </span>
          ) : null}
        </div>
        <Link
          href={`/hackathons/${e.slug}`}
          className="text-paper block font-semibold hover:underline"
        >
          {e.title}
        </Link>
        {e.project ? (
          <p className="text-muted flex items-center gap-1.5 text-sm">
            <FileCode2 className="size-4 shrink-0" />
            {e.projectId ? (
              <Link
                href={`/hackathons/${e.slug}/projects/${e.projectId}`}
                className="text-paper truncate hover:underline"
              >
                {e.project}
              </Link>
            ) : (
              <span className="truncate">{e.project}</span>
            )}
            {e.team ? <span className="text-subtle truncate">· team {e.team}</span> : null}
          </p>
        ) : e.team ? (
          <p className="text-muted text-sm">Team {e.team}</p>
        ) : null}
        {e.wins.length ? (
          <div className="flex flex-wrap gap-1.5">
            {e.wins.map((w) => (
              <span
                key={w}
                className="inline-flex items-center gap-1 rounded-full bg-amber-400/15 px-2.5 py-1 text-xs font-medium text-amber-500"
              >
                <Trophy className="size-3.5" /> {w}
              </span>
            ))}
          </div>
        ) : null}
        {e.certificate ? (
          <Link
            href={`/certificates/${e.certificate}`}
            className="text-success inline-flex items-center gap-1.5 text-xs font-medium hover:underline"
          >
            <BadgeCheck className="size-3.5" /> Verified certificate
          </Link>
        ) : null}
      </div>
    </li>
  );
}

/**
 * A builder's public profile: their "proof of work" across Geek Room events. Everything is
 * derived from their record; they can hide it or change their username in their profile.
 */
export default async function BuilderPage({ params }: Params) {
  const p = await getBuilder((await params).handle);
  if (!p) notFound();
  const url = `${siteConfig.url}/@${p.handle}`;
  const place = [p.city, countryName(p.country)].filter(Boolean).join(", ");
  const stats = [
    { label: "Events", value: p.stats.events, icon: Calendar },
    { label: "Projects", value: p.stats.projects, icon: FileCode2 },
    { label: "Wins", value: p.stats.wins, icon: Trophy },
    { label: "Certificates", value: p.stats.certificates, icon: Award },
  ];
  const links = [
    { href: p.links.github, label: "GitHub", icon: Github },
    { href: p.links.linkedin, label: "LinkedIn", icon: Linkedin },
    { href: p.links.portfolio, label: "Portfolio", icon: Globe },
    { href: p.links.twitter, label: "X", icon: Globe },
  ].filter((l) => l.href);

  return (
    <section className="pt-28 pb-24 sm:pt-36">
      <Container className="max-w-5xl">
        <div className="surface rounded-[32px] p-7 sm:p-9">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            {p.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.image} alt="" className="size-24 rounded-full object-cover" />
            ) : (
              <div className="bg-orange-soft text-orange grid size-24 place-items-center rounded-full text-3xl font-semibold">
                {p.name.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <h1 className="text-paper text-3xl font-semibold tracking-tight">{p.name}</h1>
              <p className="text-subtle mt-0.5 text-sm">@{p.handle}</p>
              {p.headline ? <p className="text-muted mt-2">{p.headline}</p> : null}
              {place ? <p className="text-subtle mt-1 text-sm">{place}</p> : null}
            </div>
            <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
              <a
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#0a66c2] px-4 py-2 text-sm font-medium text-white hover:bg-[#004182]"
              >
                <Linkedin className="size-4" /> Share on LinkedIn
              </a>
              <CopyCode code="Copy profile link" value={url} />
            </div>
          </div>
          {p.bio ? <p className="text-paper mt-6 max-w-2xl leading-relaxed">{p.bio}</p> : null}
          {links.length || p.skills.length ? (
            <div className="mt-6 flex flex-wrap items-center gap-2">
              {links.map((l) => (
                <a
                  key={l.label}
                  href={l.href}
                  target="_blank"
                  rel="noopener noreferrer me"
                  className="border-line text-muted hover:text-paper inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm"
                >
                  <l.icon className="size-4" /> {l.label}
                </a>
              ))}
              {p.skills.map((s) => (
                <span key={s} className="bg-ink-3 text-muted rounded-full px-3 py-1.5 text-sm">
                  {s}
                </span>
              ))}
            </div>
          ) : null}
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="surface rounded-[24px] p-5">
              <dt className="text-subtle flex items-center gap-1.5 text-xs">
                <s.icon className="size-3.5" /> {s.label}
              </dt>
              <dd className="text-paper mt-1 text-3xl font-semibold tabular-nums">
                {formatNumber(s.value)}
              </dd>
            </div>
          ))}
        </dl>

        {p.badges.length ? (
          <div className="mt-10">
            <h2 className="text-paper text-xl font-semibold">Badges</h2>
            <ul className="mt-4 flex flex-wrap gap-3">
              {p.badges.map((b) => (
                <li
                  key={b.key}
                  title={b.description}
                  className="surface flex items-center gap-2.5 rounded-full py-2 pr-4 pl-2"
                >
                  <span className="bg-ink-3 grid size-9 place-items-center rounded-full text-lg">
                    {BADGE_ICON[b.key] ?? "⭐"}
                  </span>
                  <span>
                    <span className="text-paper block text-sm font-medium">{b.label}</span>
                    <span className="text-subtle block text-xs">{b.description}</span>
                  </span>
                </li>
              ))}
            </ul>
            {p.stats.streak >= 2 ? (
              <p className="text-muted mt-3 flex items-center gap-1.5 text-sm">
                <Flame className="size-4 text-orange-500" /> Longest streak: {p.stats.streak} months
                in a row with an event
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="mt-10">
          <h2 className="text-paper text-xl font-semibold">Events</h2>
          {p.events.length ? (
            <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {p.events.map((e) => (
                <EventCard key={`${e.slug}-${e.role}`} e={e} />
              ))}
            </ul>
          ) : (
            <p className="surface text-muted mt-4 rounded-[24px] p-6">
              No events yet.{" "}
              <Link href="/hackathons" className="text-orange hover:underline">
                Find one to join
              </Link>
              .
            </p>
          )}
        </div>

        <p className="text-subtle mt-10 text-xs">
          On Spaces since {monthYear(p.memberSince)}. Built from their Geek Room record.
        </p>
      </Container>
    </section>
  );
}
