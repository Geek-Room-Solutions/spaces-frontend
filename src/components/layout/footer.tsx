import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

import { LogoMark } from "@/components/brand/logo";
import { InstagramIcon, LinkedInIcon } from "@/components/brand/social-icons";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Container } from "@/components/ui/container";
import { siteConfig } from "@/config/site";
import { footerNav } from "@/content/navigation";

const socials = [
  { label: "LinkedIn", href: siteConfig.social.linkedin, Icon: LinkedInIcon },
  { label: "Instagram", href: siteConfig.social.instagram, Icon: InstagramIcon },
];

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="relative mt-10 overflow-hidden">
      <Container>
        <div className="surface rounded-[32px] p-8 sm:p-12">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1.5fr_repeat(3,1fr)]">
            <div className="max-w-sm">
              <Link href="/" className="flex items-center gap-2.5" aria-label="Geek Space home">
                <LogoMark className="h-7" />
                <span className="text-paper text-lg font-semibold tracking-[-0.02em]">
                  Geek Space
                </span>
              </Link>
              <p className="text-muted mt-5 text-[15px] leading-relaxed">
                A global builder community and program platform: hackathons, meetups, workshops,
                sessions and hiring challenges for 150K+ developers, founders and companies.
              </p>
              <a
                href={`mailto:${siteConfig.email}`}
                className="text-paper hover:text-orange mt-6 inline-flex items-center gap-1.5 text-sm font-medium transition-colors"
              >
                {siteConfig.email} <ArrowUpRight className="size-3.5" />
              </a>
              <div className="mt-6 flex items-center gap-2">
                {socials.map(({ label, href, Icon }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="bg-ink-3 text-muted hover:bg-orange grid size-9 place-items-center rounded-full transition-colors hover:text-white"
                  >
                    <Icon className="size-4" />
                  </a>
                ))}
              </div>
            </div>

            {footerNav.map((group) => (
              <div key={group.title}>
                <h3 className="text-paper text-sm font-semibold tracking-tight">{group.title}</h3>
                <ul className="mt-4 space-y-2.5">
                  {group.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        href={link.href}
                        {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                        className="text-muted hover:text-paper text-sm transition-colors"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="border-line mt-12 flex flex-col gap-5 border-t pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-subtle text-[13px]">
              © {year} {siteConfig.organization}. Learn, connect, grow.
            </p>
            <div className="text-subtle flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px]">
              <Link href="/legal/privacy-policy" className="hover:text-paper transition-colors">
                Privacy
              </Link>
              <Link
                href="/legal/terms-and-conditions"
                className="hover:text-paper transition-colors"
              >
                Terms
              </Link>
              <Link href="/contact-us" className="hover:text-paper transition-colors">
                Contact
              </Link>
              <span className="bg-ink-3 flex items-center gap-1 rounded-full py-0.5 pr-0.5 pl-3">
                Appearance <ThemeToggle className="size-8" />
              </span>
            </div>
          </div>
        </div>
      </Container>

      <p
        aria-hidden="true"
        className="pointer-events-none mt-4 -mb-[0.2em] bg-[linear-gradient(to_bottom,var(--gr-line-strong),transparent_85%)] bg-clip-text text-center text-[min(17vw,20rem)] leading-none font-semibold tracking-[-0.06em] text-transparent select-none"
      >
        Geek Space
      </p>
    </footer>
  );
}
