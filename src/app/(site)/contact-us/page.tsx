import { ArrowUpRight, Mail } from "lucide-react";
import type { Metadata } from "next";

import { InstagramIcon, LinkedInIcon } from "@/components/brand/social-icons";
import { ContactForm } from "@/components/contact/contact-form";
import { Container } from "@/components/ui/container";
import { siteConfig } from "@/config/site";
import { getPublishedProgram } from "@/lib/api/programs";
import { resolveTopic } from "@/lib/validation/contact";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Contact us",
  description:
    "Partnering on a hackathon, bringing a speaker, or hiring from the community? Drop the Geek Room team a line.",
  path: "/contact-us",
  eyebrow: "Contact",
});

const channels = [
  { label: "Email", value: siteConfig.email, href: `mailto:${siteConfig.email}`, Icon: Mail },
  { label: "LinkedIn", value: "Geek Room", href: siteConfig.social.linkedin, Icon: LinkedInIcon },
  {
    label: "Instagram",
    value: "@geekroom__",
    href: siteConfig.social.instagram,
    Icon: InstagramIcon,
  },
];

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ topic?: string; program?: string }>;
}) {
  const { topic, program } = await searchParams;
  const programTitle = program ? (await getPublishedProgram(program))?.title : undefined;

  return (
    <section className="pt-36 pb-24 sm:pt-44">
      <Container className="grid grid-cols-1 gap-12 lg:grid-cols-[1fr_1.35fr] lg:gap-16">
        <div className="lg:pt-4">
          <p className="eyebrow">Contact</p>
          <h1 className="text-paper mt-3 text-[2.75rem] leading-[1] font-semibold tracking-[-0.05em] sm:text-7xl">
            Let&apos;s <span className="text-gradient">talk.</span>
          </h1>
          <p className="text-muted mt-6 max-w-md text-lg leading-relaxed tracking-[-0.01em]">
            Partnering on a hackathon, bringing a speaker, or hiring from the community? Drop us a
            line. We usually reply within two working days.
          </p>
          {programTitle ? (
            <p className="bg-orange-soft text-paper mt-6 rounded-2xl px-4 py-3 text-sm">
              We&apos;ll let you know when the next edition of <strong>{programTitle}</strong>{" "}
              opens.
            </p>
          ) : null}

          <ul className="surface mt-10 divide-y divide-[var(--gr-line)] overflow-hidden rounded-[28px]">
            {channels.map(({ label, value, href, Icon }) => (
              <li key={label}>
                <a
                  href={href}
                  target={href.startsWith("http") ? "_blank" : undefined}
                  rel="noopener noreferrer"
                  className="group hover:bg-ink-3/60 flex items-center gap-4 px-5 py-4 transition-colors"
                >
                  <span className="bg-ink-3 text-paper group-hover:bg-orange grid size-10 place-items-center rounded-xl transition-colors group-hover:text-white">
                    <Icon className="size-[18px]" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="text-subtle block text-[13px]">{label}</span>
                    <span className="text-paper block truncate text-[15px] font-medium">
                      {value}
                    </span>
                  </span>
                  <ArrowUpRight className="text-subtle group-hover:text-paper size-4 transition-[color,transform] group-hover:rotate-45" />
                </a>
              </li>
            ))}
          </ul>
        </div>

        <ContactForm
          defaultTopic={program ? "notify" : resolveTopic(topic)}
          program={programTitle ? program : undefined}
        />
      </Container>
    </section>
  );
}
