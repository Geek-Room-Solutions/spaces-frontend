"use client";

import {
  ArrowUpRight,
  BookOpen,
  Briefcase,
  ChevronDown,
  Globe,
  GraduationCap,
  Handshake,
  Info,
  type LucideIcon,
  Megaphone,
  MessageCircle,
  Mic,
  Plus,
  Trophy,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { Logo } from "@/components/brand/logo";
import { UserMenu } from "@/components/layout/user-menu";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { ButtonLink } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { mainNav, type NavItem, type NavLink } from "@/content/navigation";
import { cn } from "@/lib/utils";

type Group = Extract<NavItem, { children: NavLink[] }>;

const ICONS: Record<string, LucideIcon> = {
  "/for-companies": Trophy,
  "/for-companies?format=hiring#formats": Briefcase,
  "/for-companies?format=meetups#formats": Mic,
  "/for-companies#pipeline": Megaphone,
  "/for-companies#proof": Globe,
  "/host": Plus,
  "/about-us": Info,
  "/about-us#chapters": GraduationCap,
  "/our-partners": Handshake,
  "/blog": BookOpen,
  [siteConfig.communityUrl]: Users,
  "/contact-us": MessageCircle,
};

/** Promo tile on the right of each open menu. */
const PROMOS: Record<string, { title: string; body: string; href: string; cta: string }> = {
  "For Companies": {
    title: "Got a different idea?",
    body: "Tell us the problem. We'll bring 150K+ builders to it.",
    href: "/contact-us?topic=partnership",
    cta: "Pitch us",
  },
  Community: {
    title: "Join 150K+ builders",
    body: "WhatsApp, Discord and socials: where every program starts.",
    href: siteConfig.communityUrl,
    cta: "Join now",
  },
};

const isGroup = (item: NavItem): item is Group => "children" in item;

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

function external(href: string) {
  return href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {};
}

function MenuPanel({ group, onNavigate }: { group: Group; onNavigate: () => void }) {
  const promo = PROMOS[group.label];
  return (
    <div
      key={group.label}
      className="grid animate-[fade-up_0.45s_var(--ease-out-expo)_both] grid-cols-1 gap-2 px-2 pt-1 pb-2 md:grid-cols-[1fr_230px]"
    >
      <ul className="grid grid-cols-1 gap-0.5 sm:grid-cols-2">
        {group.children.map((link) => {
          const Icon = ICONS[link.href] ?? ArrowUpRight;
          return (
            <li key={link.href}>
              <Link
                href={link.href}
                {...external(link.href)}
                onClick={onNavigate}
                className="group hover:bg-ink-3/70 flex gap-3 rounded-2xl p-3 transition-colors"
              >
                <span className="bg-ink-3 text-paper group-hover:bg-orange grid size-9 shrink-0 place-items-center rounded-xl transition-colors group-hover:text-white">
                  <Icon className="size-4" />
                </span>
                <span className="min-w-0">
                  <span className="text-paper block text-sm font-medium tracking-tight">
                    {link.label}
                  </span>
                  {link.description ? (
                    <span className="text-subtle mt-0.5 block text-[12.5px] leading-snug">
                      {link.description}
                    </span>
                  ) : null}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      {promo ? (
        <Link
          href={promo.href}
          {...external(promo.href)}
          onClick={onNavigate}
          className="group relative hidden flex-col justify-between overflow-hidden rounded-2xl bg-[linear-gradient(140deg,var(--gr-orange),#ff9d5c)] p-5 text-white md:flex"
        >
          <span
            aria-hidden="true"
            className="absolute -top-10 -right-10 size-36 rounded-full bg-white/20 blur-2xl transition-transform duration-700 group-hover:scale-125"
          />
          <span className="relative">
            <span className="block text-lg leading-tight font-semibold tracking-tight">
              {promo.title}
            </span>
            <span className="mt-2 block text-[13px] leading-snug text-white/85">{promo.body}</span>
          </span>
          <span className="relative mt-6 inline-flex items-center gap-1 text-sm font-medium">
            {promo.cta}
            <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </span>
        </Link>
      ) : null}
    </div>
  );
}

function MobilePanel({ pathname }: { pathname: string }) {
  return (
    <div className="max-h-[calc(100dvh-6rem)] overflow-y-auto overscroll-contain px-2 pb-3">
      {mainNav.map((item) =>
        isGroup(item) ? (
          <div key={item.label} className="pt-4">
            <p className="text-subtle px-3 pb-1 text-xs font-medium">{item.label}</p>
            <ul className="grid grid-cols-2 gap-0.5">
              {item.children.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    {...external(link.href)}
                    className="text-paper hover:bg-ink-3/70 block rounded-xl px-3 py-2.5 text-[15px] tracking-tight"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "block rounded-xl px-3 py-3 text-[22px] font-semibold tracking-[-0.03em]",
              isActive(pathname, item.href) ? "text-orange" : "text-paper",
            )}
          >
            {item.label}
          </Link>
        ),
      )}
      <div className="border-line mt-4 grid grid-cols-2 gap-2 border-t px-1 pt-4">
        <ButtonLink href="/host" variant="ghost">
          <Plus className="size-4" /> Host
        </ButtonLink>
        <ButtonLink href="/dashboard" prefetch={false}>
          My Programs
        </ButtonLink>
      </div>
    </div>
  );
}

/**
 * Floating glass navbar that behaves like a Dynamic Island: it narrows as you scroll and morphs
 * open (instead of dropping a separate box) for the company / community menus and the mobile menu.
 */
export function Navbar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  // A group label for a desktop menu, "mobile" for the phone menu, null when closed.
  const [menu, setMenu] = useState<string | null>(null);
  // What the panel renders; kept after closing so the island can shrink around it.
  const [panel, setPanel] = useState<string | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const close = useCallback(() => setMenu(null), []);
  const show = (next: string | null) => {
    setMenu(next);
    if (next) setPanel(next);
  };
  const cancelClose = () => clearTimeout(closeTimer.current);
  const closeSoon = () => {
    cancelClose();
    closeTimer.current = setTimeout(close, 160);
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(close, [pathname, close]);

  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menu, close]);

  useEffect(() => {
    document.body.style.overflow = menu === "mobile" ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menu]);

  const open = menu !== null;
  const group = mainNav.filter(isGroup).find((g) => g.label === panel);

  return (
    <>
      <div
        aria-hidden="true"
        onClick={close}
        className={cn(
          "bg-ink/40 fixed inset-0 z-40 backdrop-blur-[3px] transition-opacity duration-500",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />
      <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-3 sm:pt-4">
        <div
          onMouseEnter={cancelClose}
          onMouseLeave={() => menu !== "mobile" && closeSoon()}
          className={cn(
            "glass-strong pointer-events-auto w-full rounded-[26px] transition-[max-width,box-shadow] duration-700 ease-[var(--ease-spring)]",
            scrolled && !open ? "max-w-[820px]" : "max-w-[1040px]",
          )}
        >
          <nav aria-label="Primary" className="flex h-[52px] items-center gap-3 pr-1.5 pl-4">
            <Logo className="shrink-0" />

            <ul className="mx-auto hidden items-center lg:flex">
              {mainNav.map((item) =>
                isGroup(item) ? (
                  <li key={item.label}>
                    <button
                      type="button"
                      aria-expanded={menu === item.label}
                      aria-controls="nav-panel"
                      onMouseEnter={() => show(item.label)}
                      onClick={() => show(menu === item.label ? null : item.label)}
                      className={cn(
                        "flex items-center gap-1 rounded-full px-3.5 py-1.5 text-[13.5px] font-medium tracking-tight whitespace-nowrap transition-colors",
                        menu === item.label || item.children.some((c) => isActive(pathname, c.href))
                          ? "text-paper"
                          : "text-muted hover:text-paper",
                      )}
                    >
                      {item.label}
                      <ChevronDown
                        className={cn(
                          "size-3.5 opacity-60 transition-transform duration-300",
                          menu === item.label && "rotate-180",
                        )}
                      />
                    </button>
                  </li>
                ) : (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onMouseEnter={close}
                      className={cn(
                        "block rounded-full px-3.5 py-1.5 text-[13.5px] font-medium tracking-tight whitespace-nowrap transition-colors",
                        isActive(pathname, item.href)
                          ? "bg-ink-3 text-paper"
                          : "text-muted hover:text-paper",
                      )}
                    >
                      {item.label}
                    </Link>
                  </li>
                ),
              )}
            </ul>

            <div className="ml-auto flex items-center gap-1 lg:ml-0">
              <ThemeToggle />
              <ButtonLink
                href="/host"
                variant="subtle"
                size="sm"
                className={cn("hidden md:inline-flex", scrolled && !open && "md:hidden")}
              >
                Host
              </ButtonLink>
              <UserMenu className="hidden sm:block" />
              <button
                type="button"
                aria-label={menu === "mobile" ? "Close menu" : "Open menu"}
                aria-expanded={menu === "mobile"}
                aria-controls="nav-panel"
                onClick={() => show(menu === "mobile" ? null : "mobile")}
                className="text-paper hover:bg-ink-3/80 relative grid size-9 place-items-center rounded-full lg:hidden"
              >
                <span
                  className={cn(
                    "bg-paper absolute h-[1.5px] w-4 rounded-full transition-transform duration-300",
                    menu === "mobile" ? "rotate-45" : "-translate-y-[3.5px]",
                  )}
                />
                <span
                  className={cn(
                    "bg-paper absolute h-[1.5px] w-4 rounded-full transition-transform duration-300",
                    menu === "mobile" ? "-rotate-45" : "translate-y-[3.5px]",
                  )}
                />
              </button>
            </div>
          </nav>

          {/* The island grows into this area instead of opening a separate dropdown. */}
          <div
            id="nav-panel"
            className={cn(
              "grid transition-[grid-template-rows] duration-500 ease-[var(--ease-spring)]",
              open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
            )}
          >
            <div className="min-h-0 overflow-hidden" inert={!open}>
              {panel === "mobile" ? (
                <MobilePanel pathname={pathname} />
              ) : group ? (
                <MenuPanel group={group} onNavigate={close} />
              ) : null}
            </div>
          </div>
        </div>
      </header>
    </>
  );
}
