import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { ProcessSteps } from "@/components/offerings/process-steps";
import { CtaBand } from "@/components/shared/cta-band";
import { OfferingIcon } from "@/components/shared/offering-icon";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { offerings } from "@/content/offerings";
import { impactStats } from "@/content/stats";
import { cn } from "@/lib/utils";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Hackathons and hiring for companies",
  description:
    "Exclusive hackathons, hiring challenges, global hackathons, speaker sessions, meetups and campus chapters: how Geek Room helps companies reach 150K+ builders.",
  path: "/offerings",
  eyebrow: "For companies",
});

/** Bento spans on a 6-column grid: two halves, three thirds, then one full-width row. */
const SPANS = ["lg:col-span-3", "lg:col-span-3", "lg:col-span-2", "lg:col-span-2", "lg:col-span-2"];

export default function OfferingsPage() {
  return (
    <>
      <section className="pt-36 sm:pt-44">
        <Container className="flex flex-col items-center text-center">
          <p className="eyebrow animate-fade-up">For companies</p>
          <h1 className="font-display text-paper animate-fade-up mt-4 max-w-4xl text-[clamp(2.75rem,7vw,5.5rem)] leading-[0.98] font-semibold tracking-[-0.05em] text-balance [animation-delay:80ms]">
            Ways to work <span className="text-gradient">with builders.</span>
          </h1>
          <p className="text-muted animate-fade-up mt-6 max-w-2xl text-lg leading-relaxed text-pretty [animation-delay:160ms] sm:text-xl">
            Six formats we run end to end, from a single evening meetup to a month-long national
            hackathon with a finale at your office.
          </p>
          <div className="animate-fade-up mt-9 flex flex-wrap justify-center gap-3 [animation-delay:240ms]">
            <ButtonLink href="/contact-us?topic=partnership" size="lg">
              Talk to the team <ArrowRight className="size-4" />
            </ButtonLink>
            <ButtonLink href="/host" variant="ghost" size="lg">
              Host it yourself
            </ButtonLink>
          </div>
        </Container>

        <Container>
          <dl className="animate-fade-up mt-20 grid grid-cols-2 gap-y-10 [animation-delay:320ms] lg:grid-cols-4">
            {impactStats.map((s) => (
              <div key={s.label} className="px-2 text-center">
                <dd className="text-paper text-4xl font-semibold tracking-[-0.05em] sm:text-5xl">
                  {s.value}
                </dd>
                <dt className="text-subtle mx-auto mt-2 max-w-[220px] text-[13px] leading-snug">
                  {s.label}
                </dt>
              </div>
            ))}
          </dl>
        </Container>
      </section>

      <section className="py-24 sm:py-32">
        <Container>
          <SectionHeading
            eyebrow="Formats"
            title="Pick the room"
            highlight="you want to be in."
            description="Every format comes with a program page, campaigns across our channels and a team on the ground."
          />

          <ul className="mt-14 grid grid-cols-1 gap-4 lg:grid-cols-6">
            {offerings.map((o, i) => {
              const image = o.features[0]?.image;
              const wide = i === offerings.length - 1 && offerings.length > SPANS.length;
              return (
                <li key={o.slug} className={cn("reveal", wide ? "lg:col-span-6" : SPANS[i])}>
                  <Link
                    href={`/offerings/${o.slug}`}
                    className={cn(
                      "group surface flex h-full flex-col overflow-hidden rounded-[32px] transition-[transform,box-shadow] duration-500 ease-[var(--ease-spring)] hover:-translate-y-1 hover:shadow-[var(--glass-shadow)]",
                      wide && "lg:grid lg:grid-cols-[1fr_1.1fr]",
                    )}
                  >
                    <div className={cn("flex flex-1 flex-col p-7 sm:p-8", wide && "lg:p-10")}>
                      <div className="flex items-start justify-between">
                        <OfferingIcon name={o.icon} />
                        <span className="bg-ink-3 text-paper group-hover:bg-orange grid size-9 place-items-center rounded-full transition-colors duration-300 group-hover:text-white">
                          <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:rotate-45" />
                        </span>
                      </div>
                      <h2 className="text-paper mt-8 text-2xl font-semibold tracking-[-0.03em] sm:text-[28px]">
                        {o.title}
                      </h2>
                      <p className="text-muted mt-2 max-w-lg text-[15px] leading-relaxed">
                        {o.summary}
                      </p>
                      <p className="text-orange mt-auto pt-6 text-sm font-medium">{o.hero.cta}</p>
                    </div>
                    {image ? (
                      <div
                        className={cn(
                          "px-3 pb-3",
                          wide ? "lg:py-3 lg:pr-3 lg:pl-0" : i > 1 && "lg:hidden",
                        )}
                      >
                        <div
                          className={cn(
                            "bg-ink-3 relative aspect-[16/9] overflow-hidden rounded-[24px]",
                            wide && "lg:aspect-auto lg:h-full",
                          )}
                        >
                          <Image
                            src={image}
                            alt=""
                            fill
                            sizes="(min-width: 1024px) 600px, 100vw"
                            className="object-cover transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.04]"
                          />
                        </div>
                      </div>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </Container>
      </section>

      <ProcessSteps />

      <CtaBand
        title="Not sure which fits?"
        highlight="Let's figure it out."
        cta="Talk to the team"
      />
    </>
  );
}
