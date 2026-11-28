import { Plus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { partners } from "@/content/partners";

/** Logo wall of soft tiles, with an open "your logo" tile for prospective partners. */
export function PartnersShowcase(_props: { index?: number }) {
  return (
    <section className="py-24 sm:py-32">
      <Container>
        <SectionHeading
          eyebrow="Partners"
          title="The companies that"
          highlight="back the build."
          description="Global AI labs, fintech and developer-tool companies that power Geek Room hackathons and meetups."
        />
        <ul className="mt-14 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {partners.map((p) => (
            <li
              key={p.name}
              className="surface reveal grid aspect-[16/9] place-items-center rounded-[24px] p-6"
            >
              <Image
                src={p.logo}
                alt={p.name}
                width={140}
                height={44}
                className="logo-mono h-9 w-auto max-w-[75%] object-contain"
              />
            </li>
          ))}
          <li className="reveal">
            <Link
              href="/contact-us?topic=partnership"
              className="border-line-strong text-subtle hover:text-orange hover:border-orange flex aspect-[16/9] flex-col items-center justify-center gap-2 rounded-[24px] border border-dashed text-sm font-medium transition-colors"
            >
              <Plus className="size-5" /> Your logo
            </Link>
          </li>
        </ul>
      </Container>
    </section>
  );
}
