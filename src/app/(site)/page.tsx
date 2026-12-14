import type { Metadata } from "next";

import { FeaturedPrograms } from "@/components/home/featured-programs";
import { Hero } from "@/components/home/hero";
import { HowItWorks } from "@/components/home/how-it-works";
import { OfferingsGrid } from "@/components/home/offerings-grid";
import { StatsBand } from "@/components/home/stats-band";
import { Testimonials } from "@/components/home/testimonials";
import { CtaBand } from "@/components/shared/cta-band";
import { JsonLd } from "@/components/shared/json-ld";
import { LogoMarquee } from "@/components/shared/logo-marquee";
import { siteConfig } from "@/config/site";
import { absoluteUrl, HOME_TITLE, pageMetadata } from "@/lib/seo";
import { getHomepage } from "@/lib/api/programs";

// Query current featured programs at request time, not during database-free image builds.
export const dynamic = "force-dynamic";

const base = pageMetadata({
  title: HOME_TITLE,
  description: siteConfig.description,
  path: "/",
  eyebrow: `${siteConfig.name} by ${siteConfig.organization}`,
});

export const metadata: Metadata = {
  ...base,
  // The home page keeps the full brand title instead of "<page> | Spaces".
  title: {
    absolute: `${siteConfig.name} by ${siteConfig.organization}: Hackathons, Programs & Builder Community`,
  },
};

/** Who runs the site and how to search it: shown by search engines as the brand panel. */
const siteJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${siteConfig.mainSite}/#organization`,
      name: siteConfig.organization,
      url: siteConfig.mainSite,
      description:
        "Geek Room is a builder community of 150K+ developers that runs hackathons, hiring challenges, meetups and campus chapters with partner companies, and hosts events on Spaces.",
      foundingDate: "2023",
      foundingLocation: { "@type": "Place", name: "Delhi, India" },
      logo: absoluteUrl("/apple-icon.png"),
      email: siteConfig.email,
      sameAs: [siteConfig.social.linkedin, siteConfig.social.instagram, siteConfig.social.linktree],
    },
    {
      "@type": "WebSite",
      "@id": `${siteConfig.url}/#website`,
      name: siteConfig.name,
      alternateName: `${siteConfig.name} by ${siteConfig.organization}`,
      url: siteConfig.url,
      inLanguage: "en-IN",
      publisher: { "@id": `${siteConfig.mainSite}/#organization` },
      potentialAction: {
        "@type": "SearchAction",
        target: {
          "@type": "EntryPoint",
          urlTemplate: `${siteConfig.url}/hackathons?q={search_term_string}`,
        },
        "query-input": "required name=search_term_string",
      },
    },
  ],
};

export default async function HomePage() {
  // Platform admins choose the featured cards (/admin/homepage).
  const { featured } = await getHomepage();

  return (
    <>
      <JsonLd data={siteJsonLd} />
      <Hero />
      <StatsBand />
      <LogoMarquee />
      <FeaturedPrograms programs={featured} />
      <HowItWorks />
      <OfferingsGrid />
      <Testimonials />
      <CtaBand
        title="Your next build"
        highlight="starts here."
        cta="Explore hackathons"
        href="/hackathons"
      />
    </>
  );
}
