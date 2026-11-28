import Image from "next/image";

import { Marquee } from "@/components/ui/marquee";
import { partners } from "@/content/partners";

/** Endless, one-colour partner strip. */
export function LogoMarquee({ label = "Hackathons powered by" }: { label?: string }) {
  return (
    <section aria-label="Partners" className="py-20 sm:py-24">
      <p className="text-subtle mb-8 px-6 text-center text-sm font-medium">{label}</p>
      <Marquee duration={50} gap="clamp(3.5rem, 5vw, 5rem)">
        {partners.map((partner) => (
          <li key={partner.name} className="shrink-0">
            <Image
              src={partner.logo}
              alt={partner.name}
              width={140}
              height={40}
              className="logo-mono h-7 w-auto max-w-[130px] object-contain sm:h-8"
            />
          </li>
        ))}
      </Marquee>
    </section>
  );
}
