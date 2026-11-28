import { UserRound } from "lucide-react";
import Image from "next/image";

import { Container } from "@/components/ui/container";
import { Marquee } from "@/components/ui/marquee";
import { SectionHeading } from "@/components/ui/section-heading";
import { hackerTestimonials, partnerTestimonials, type Testimonial } from "@/content/testimonials";

/** Quote with its highlight phrase picked out in the accent. */
function Quote({ t }: { t: Testimonial }) {
  if (!t.highlight || !t.quote.includes(t.highlight)) return <>{t.quote}</>;
  const [before, after] = t.quote.split(t.highlight);
  return (
    <>
      {before}
      <span className="text-orange">{t.highlight}</span>
      {after}
    </>
  );
}

/** A quiet label with hairlines either side, naming the group of quotes below it. */
function GroupLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-4">
      <span aria-hidden="true" className="bg-line h-px flex-1" />
      <h3 className="text-subtle shrink-0 text-xs font-semibold tracking-[0.16em] uppercase">
        {children}
      </h3>
      <span aria-hidden="true" className="bg-line h-px flex-1" />
    </div>
  );
}

export function Testimonials(_props: { index?: number }) {
  return (
    <section className="py-24 sm:py-32">
      <Container>
        <SectionHeading
          align="center"
          eyebrow="Testimonials"
          title="Loved by partners."
          highlight="Trusted by builders."
          description="Partners, mentors and hackers on what it's like to build with Geek Room."
        />

        <div className="mt-16">
          <GroupLabel>From our partners</GroupLabel>
        </div>
        <ul className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-3">
          {partnerTestimonials.map((t) => (
            <li key={t.name} className="surface reveal flex flex-col rounded-[32px] p-8">
              <blockquote className="text-paper flex-1 text-xl leading-snug font-medium tracking-[-0.02em]">
                &ldquo;
                <Quote t={t} />
                &rdquo;
              </blockquote>
              <figcaption className="mt-8 flex items-center gap-3">
                {t.avatar ? (
                  <Image
                    src={t.avatar}
                    alt=""
                    width={44}
                    height={44}
                    className="size-11 rounded-full object-cover"
                  />
                ) : null}
                <div>
                  <p className="text-paper text-sm font-semibold">{t.name}</p>
                  <p className="text-subtle text-[13px]">
                    {t.role}, {t.company}
                  </p>
                </div>
              </figcaption>
            </li>
          ))}
        </ul>

        <div className="mt-20 sm:mt-24">
          <GroupLabel>From the builders</GroupLabel>
        </div>
      </Container>

      <Marquee duration={70} gap="1rem" className="mt-8">
        {hackerTestimonials.map((h) => (
          <li
            key={h.quote}
            className="bg-ink-2/70 border-line flex w-[300px] shrink-0 flex-col justify-between gap-8 self-stretch rounded-[28px] border p-6 sm:w-[360px]"
          >
            <p className="text-paper text-[15px] leading-relaxed">&ldquo;{h.quote}&rdquo;</p>
            <div className="flex items-center gap-3">
              <span className="bg-ink-3 text-subtle grid size-9 place-items-center rounded-full">
                <UserRound className="size-4" />
              </span>
              <div>
                <p className="text-paper text-[13px] font-semibold">Participant</p>
                <p className="text-subtle text-[12px]">{h.event}</p>
              </div>
            </div>
          </li>
        ))}
      </Marquee>
    </section>
  );
}
