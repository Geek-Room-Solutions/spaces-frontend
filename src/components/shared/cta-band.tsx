import { ArrowRight } from "lucide-react";

import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

type CtaBandProps = {
  title?: string;
  highlight?: string;
  cta?: string;
  href?: string;
};

/** Closing call to action: a calm, glowing panel with one clear next step. */
export function CtaBand({
  title = "Bring the problem.",
  highlight = "We'll bring the builders.",
  cta = "Start a conversation",
  href = "/contact-us?topic=partnership",
}: CtaBandProps) {
  const external = href.startsWith("http");
  return (
    <section className="py-24 sm:py-32">
      <Container>
        <div className="surface reveal relative isolate overflow-hidden rounded-[40px] px-6 py-20 text-center sm:px-12 sm:py-28">
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-[radial-gradient(60%_70%_at_50%_110%,var(--glow-a),transparent_70%),radial-gradient(40%_50%_at_0%_0%,var(--glow-b),transparent_70%)]"
          />
          <p className="text-paper mx-auto max-w-4xl text-[clamp(2.5rem,6vw,4.75rem)] leading-[1] font-semibold tracking-[-0.05em] text-balance">
            {title} <span className="text-gradient">{highlight}</span>
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <ButtonLink href={href} size="lg" external={external}>
              {cta} <ArrowRight className="size-4" />
            </ButtonLink>
            {href === "/hackathons" ? (
              <ButtonLink href="/host" variant="ghost" size="lg">
                Host a hackathon
              </ButtonLink>
            ) : (
              <ButtonLink href="/hackathons" variant="ghost" size="lg">
                Browse hackathons
              </ButtonLink>
            )}
          </div>
        </div>
      </Container>
    </section>
  );
}
