import Image from "next/image";

import { Marquee } from "@/components/ui/marquee";
import { partners } from "@/content/partners";

/** Endless, one-colour partner strip. */
export function LogoMarquee({ label = "Hackathons powered by" }: { label?: string }) {
  return (
    <section aria-label="Partners" className="pt-20 pb-6 sm:pt-24 sm:pb-8">
      <h2 className="text-paper mb-10 px-6 text-center text-xl font-semibold tracking-[-0.02em] sm:mb-12 sm:text-2xl">
        {label}
      </h2>
      <Marquee duration={50} gap="clamp(4rem, 6vw, 6rem)">
        {partners.map((partner) => (
          <li key={partner.name} className="shrink-0">
            <Image
              src={partner.logo}
              alt={partner.name}
              width={220}
              height={56}
              className="logo-mono h-10 w-auto max-w-[170px] object-contain sm:h-14 sm:max-w-[220px]"
            />
          </li>
        ))}
      </Marquee>
    </section>
  );
}
