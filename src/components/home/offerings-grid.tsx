import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

import { OfferingIcon } from "@/components/shared/offering-icon";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { DarkStage } from "@/components/ui/dark-stage";
import { offerings } from "@/content/offerings";

/** Where each service tile leads now that every format lives on /for-companies. */
function offeringHref(slug: string) {
  if (slug === "campus-chapters") return "/about-us#chapters";
  const format: Record<string, string> = {
    "exclusive-hackathons": "office",
    "hiring-challenges": "hiring",
    "global-hackathons": "global",
    "speaker-sessions": "meetups",
    "meetups-and-campaigns": "meetups",
  };
  return format[slug] ? `/for-companies?format=${format[slug]}#formats` : "/for-companies";
}
import { impactStats } from "@/content/stats";

/**
 * "For companies" band on an always-dark stage.
 */
export function OfferingsGrid() {
  return (
    <DarkStage className="sm:py-32">
      <Container>
        <SectionHeading
          eyebrow="For companies"
          title="Put your brand in front of"
          highlight="the sharpest builders."
          description="Hackathons at your office, hiring challenges, speaker sessions and campus reach, run end to end by the Geek Room team."
        />

        <dl className="border-line mt-14 grid grid-cols-2 gap-6 border-y py-8 lg:grid-cols-4">
          {impactStats.map((s) => (
            <div key={s.label}>
              <dd className="text-paper text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
                {s.value}
              </dd>
              <dt className="text-subtle mt-1.5 max-w-[220px] text-[13px] leading-snug">
                {s.label}
              </dt>
            </div>
          ))}
        </dl>

        <ul className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {offerings.map((o) => (
            <li key={o.slug} className="reveal">
              <Link
                href={offeringHref(o.slug)}
                className="group border-line flex h-full flex-col rounded-[28px] border bg-white/[0.04] p-7 transition-[background-color,transform] duration-500 ease-[var(--ease-spring)] hover:-translate-y-1 hover:bg-white/[0.08]"
              >
                <div className="flex items-start justify-between">
                  <OfferingIcon name={o.icon} />
                  <ArrowUpRight className="text-subtle group-hover:text-paper size-5 transition-[color,transform] duration-300 group-hover:rotate-45" />
                </div>
                <h3 className="text-paper mt-8 text-xl font-semibold tracking-[-0.025em]">
                  {o.title}
                </h3>
                <p className="text-muted mt-2 text-[15px] leading-relaxed">{o.summary}</p>
              </Link>
            </li>
          ))}
        </ul>

        <Link
          href="/contact-us?topic=partnership"
          className="group mt-3 flex flex-col items-start justify-between gap-6 rounded-[28px] bg-[linear-gradient(120deg,var(--gr-orange),#ff9d5c)] p-7 text-white sm:flex-row sm:items-center sm:px-9"
        >
          <span>
            <span className="block text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
              Got a different idea?
            </span>
            <span className="mt-1 block text-white/85">
              Pitch it to us. We usually reply within two working days.
            </span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-black transition-transform group-hover:scale-[1.03]">
            Start a conversation <ArrowUpRight className="size-4" />
          </span>
        </Link>
      </Container>
    </DarkStage>
  );
}
