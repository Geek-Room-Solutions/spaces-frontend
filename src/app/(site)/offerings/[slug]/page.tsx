import { ArrowLeft, ArrowRight, ArrowUpRight, Check } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Testimonials } from "@/components/home/testimonials";
import { ProcessSteps } from "@/components/offerings/process-steps";
import { ProgramCard } from "@/components/programs/program-card";
import { CtaBand } from "@/components/shared/cta-band";
import { OfferingIcon } from "@/components/shared/offering-icon";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { getOffering, offerings } from "@/content/offerings";
import { getPublishedPrograms } from "@/lib/api/programs";
import { cn } from "@/lib/utils";
import type { Program } from "@/types/program";
import { pageMetadata } from "@/lib/seo";

type Params = { slug: string };

// Resolve published case studies at request time, not during database-free image builds.
export const dynamic = "force-dynamic";
export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return offerings.map((o) => ({ slug: o.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const offering = getOffering(slug);
  if (!offering) return {};
  return pageMetadata({
    title: offering.title,
    description: offering.summary,
    path: `/offerings/${offering.slug}`,
    eyebrow: "For companies",
  });
}

export default async function OfferingPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const offering = getOffering(slug);
  if (!offering) notFound();

  // One read of the published list, kept in case-study order.
  const published = await getPublishedPrograms();
  const cases = offering.caseStudies
    .map((s) => published.find((p) => p.slug === s))
    .filter((p): p is Program => Boolean(p));
  const spotlight = cases[0];
  const contactHref = `/contact-us?topic=${offering.slug}`;
  const position = offerings.findIndex((o) => o.slug === offering.slug) + 1;
  const next = offerings[position % offerings.length]!;

  return (
    <>
      {/* Hero: centred statement, then the receipts on a raised panel */}
      <section className="pt-36 sm:pt-44">
        <Container className="flex flex-col items-center text-center">
          <Link
            href="/offerings"
            className="text-subtle hover:text-paper animate-fade-up inline-flex items-center gap-1.5 text-sm font-medium transition-colors"
          >
            <ArrowLeft className="size-3.5" /> For companies
          </Link>
          <OfferingIcon name={offering.icon} className="animate-fade-up mt-8 size-14" />
          <h1 className="font-display text-paper animate-fade-up mt-6 max-w-4xl text-[clamp(2.75rem,7vw,5.5rem)] leading-[0.98] font-semibold tracking-[-0.05em] text-balance [animation-delay:80ms]">
            {offering.hero.title} <span className="text-gradient">{offering.hero.highlight}</span>
          </h1>
          <p className="text-muted animate-fade-up mt-6 max-w-2xl text-lg leading-relaxed text-pretty [animation-delay:160ms] sm:text-xl">
            {offering.hero.description}
          </p>
          <div className="animate-fade-up mt-9 flex flex-wrap justify-center gap-3 [animation-delay:240ms]">
            <ButtonLink href={contactHref} size="lg">
              {offering.hero.cta} <ArrowRight className="size-4" />
            </ButtonLink>
            <ButtonLink href="/offerings" variant="ghost" size="lg">
              All formats
            </ButtonLink>
          </div>
        </Container>

        <Container className="animate-fade-up mt-16 [animation-delay:320ms] sm:mt-20">
          <div className="surface mx-auto max-w-[1080px] rounded-[36px] p-2 sm:p-3">
            <div className="px-4 py-8 sm:px-6 sm:py-10">
              <p className="text-subtle text-center text-[13px] font-medium">
                {spotlight ? `From ${spotlight.title}` : "By the numbers"}
              </p>
              <dl
                className={cn(
                  "mt-5 grid grid-cols-2 gap-y-6",
                  offering.showcase.length >= 4 ? "lg:grid-cols-4" : "lg:grid-cols-3",
                )}
              >
                {offering.showcase.map((s) => (
                  <div key={s.label} className="px-2 text-center">
                    <dd className="text-paper text-3xl font-semibold tracking-[-0.045em] sm:text-4xl">
                      {s.value}
                    </dd>
                    <dt className="text-subtle mt-1 text-[13px]">{s.label}</dt>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </Container>
      </section>

      {/* What you get: alternating feature rows */}
      <section className="py-24 sm:py-32">
        <Container>
          <SectionHeading
            align="center"
            eyebrow="What you get"
            title="Everything handled,"
            highlight="end to end."
          />
          <ol className="mt-16 space-y-20 sm:space-y-28">
            {offering.features.map((feature, i) => (
              <li
                key={feature.title}
                className="reveal grid grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-16"
              >
                <div className={cn(i % 2 === 1 && "lg:order-2")}>
                  <p className="eyebrow">{feature.eyebrow}</p>
                  <h3 className="text-paper mt-3 text-3xl leading-tight font-semibold tracking-[-0.035em] text-balance sm:text-4xl">
                    {feature.title}
                  </h3>
                  <ul className="mt-7 space-y-3.5">
                    {feature.points.map((point) => (
                      <li key={point} className="text-muted flex gap-3 text-[15px] leading-relaxed">
                        <span className="bg-orange-soft text-orange mt-0.5 grid size-5 shrink-0 place-items-center rounded-full">
                          <Check className="size-3" strokeWidth={3} />
                        </span>
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="surface rounded-[32px] p-2">
                  <div className="bg-ink-3 relative aspect-[16/10] overflow-hidden rounded-[26px]">
                    <Image
                      src={feature.image}
                      alt={feature.imageAlt}
                      fill
                      sizes="(min-width: 1024px) 600px, 100vw"
                      className="object-cover"
                    />
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <ProcessSteps />

      {cases.length ? (
        <section className="pt-24 sm:pt-32">
          <Container>
            <SectionHeading
              eyebrow="Case studies"
              title="Run with"
              highlight="Geek Room."
              description="Programs in this format, with their pages, results and recaps."
            />
            <ul className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {cases.map((p) => (
                <li key={p.slug} className="reveal">
                  <ProgramCard program={p} />
                </li>
              ))}
            </ul>
          </Container>
        </section>
      ) : null}

      <Testimonials />

      <section>
        <Container>
          <Link
            href={`/offerings/${next.slug}`}
            className="group surface flex items-center justify-between gap-6 rounded-[32px] p-7 transition-[transform,box-shadow] duration-500 ease-[var(--ease-spring)] hover:-translate-y-1 hover:shadow-[var(--glass-shadow)] sm:p-9"
          >
            <span className="flex items-center gap-5">
              <OfferingIcon name={next.icon} className="hidden sm:grid" />
              <span>
                <span className="text-subtle block text-sm font-medium">Next format</span>
                <span className="text-paper mt-1 block text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
                  {next.title}
                </span>
              </span>
            </span>
            <span className="bg-ink-3 text-paper group-hover:bg-orange grid size-12 shrink-0 place-items-center rounded-full transition-colors duration-300 group-hover:text-white">
              <ArrowUpRight className="size-5 transition-transform duration-300 group-hover:rotate-45" />
            </span>
          </Link>
        </Container>
      </section>

      <CtaBand title="Ready when" highlight="you are." cta={offering.hero.cta} href={contactHref} />
    </>
  );
}
