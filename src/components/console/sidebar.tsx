"use client";

import {
  Award,
  BadgeCheck,
  BarChart3,
  BookOpen,
  CalendarClock,
  CalendarDays,
  ChevronRight,
  ClipboardList,
  FileText,
  Gavel,
  GraduationCap,
  Handshake,
  HelpCircle,
  Image as ImageIcon,
  Inbox,
  Layers,
  LayoutDashboard,
  Link2,
  Lock,
  Mail,
  Medal,
  Megaphone,
  Menu,
  PanelsTopLeft,
  PhoneCall,
  ScanLine,
  ScrollText,
  Search,
  Settings,
  ShieldCheck,
  Shuffle,
  SquarePen,
  Timer,
  Trophy,
  UserRound,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import { LogoMark } from "@/components/brand/logo";
import { permissionForPath, type Permission } from "@/lib/permissions";
import { cn } from "@/lib/utils";

type Item = { label: string; path: string; Icon: LucideIcon; keywords?: string };

/**
 * Overview first, then day-to-day work (Manage), the event page's content, registration,
 * people and settings. Labels and order only; paths are unchanged.
 */
export const CONSOLE_NAV: { group: string; items: Item[] }[] = [
  {
    group: "",
    items: [
      { label: "Dashboard", path: "", Icon: LayoutDashboard, keywords: "home overview" },
      {
        label: "Health check",
        path: "health",
        Icon: ShieldCheck,
        keywords: "links dates broken problems issues",
      },
      { label: "Analytics", path: "analytics", Icon: BarChart3, keywords: "views stats graphs" },
    ],
  },
  {
    group: "Manage",
    items: [
      { label: "Participants", path: "participants", Icon: UserRound, keywords: "people approve" },
      { label: "Teams", path: "teams", Icon: Users, keywords: "select reject waitlist" },
      { label: "Check-in", path: "checkin", Icon: ScanLine, keywords: "qr pass scan" },
      { label: "Submissions", path: "submissions", Icon: FileText, keywords: "projects review" },
      { label: "Winners", path: "results", Icon: Medal, keywords: "results awards" },
      { label: "Certificates", path: "certificates", Icon: Award },
      { label: "Announcements", path: "announcements", Icon: Megaphone },
      { label: "Emails", path: "communications", Icon: Mail, keywords: "communications send" },
      { label: "Email automation", path: "communications/automation", Icon: Timer },
      { label: "Replies", path: "communications/inbox", Icon: Inbox, keywords: "inbox" },
      { label: "Phases & timeline", path: "phases", Icon: CalendarDays, keywords: "rounds dates" },
      { label: "Tracks & themes", path: "tracks", Icon: Layers },
      {
        label: "Other events",
        path: "events",
        Icon: CalendarClock,
        keywords: "sessions workshops side events",
      },
    ],
  },
  {
    group: "Content",
    items: [
      { label: "Basics", path: "content/basics", Icon: SquarePen, keywords: "title dates venue" },
      {
        label: "Branding",
        path: "content/branding",
        Icon: ImageIcon,
        keywords: "banner logo cover",
      },
      {
        label: "About",
        path: "content/page",
        Icon: PanelsTopLeft,
        keywords: "page content overview",
      },
      { label: "Rules", path: "content/rules", Icon: ScrollText },
      { label: "Prizes", path: "content/prizes", Icon: Trophy },
      { label: "Sponsors", path: "content/sponsors", Icon: Handshake, keywords: "partners" },
      { label: "FAQs", path: "content/faqs", Icon: HelpCircle, keywords: "questions" },
      { label: "Links", path: "resources", Icon: BookOpen, keywords: "resources docs" },
    ],
  },
  {
    group: "Registration",
    items: [
      {
        label: "Custom form",
        path: "registration",
        Icon: ClipboardList,
        keywords: "questions capacity limits",
      },
      { label: "Referral links", path: "referrals", Icon: Link2, keywords: "ref utm" },
      {
        label: "Eligibility criteria",
        path: "content/eligibility",
        Icon: BadgeCheck,
        keywords: "who can take part",
      },
      {
        label: "Entry type",
        path: "form",
        Icon: Shuffle,
        keywords: "submission form switch registration",
      },
    ],
  },
  {
    group: "Submission form",
    items: [
      {
        label: "Form builder",
        path: "form",
        Icon: ClipboardList,
        keywords: "questions submission entry",
      },
      { label: "Responses", path: "form/responses", Icon: Inbox, keywords: "submissions export" },
    ],
  },
  {
    group: "People",
    items: [
      { label: "Judges", path: "people/judge", Icon: Gavel },
      { label: "Mentors", path: "people/mentor", Icon: GraduationCap },
      { label: "Contacts", path: "people/contact", Icon: PhoneCall },
    ],
  },
  {
    group: "Settings",
    items: [
      { label: "Publish & access", path: "settings", Icon: Settings, keywords: "team archive" },
    ],
  },
];

/** Sections that only mean something when people register (empty on form events). */
const REGISTRATION_ONLY = new Set([
  "participants",
  "teams",
  "checkin",
  "submissions",
  "referrals",
  "content/eligibility",
]);

/** The sidebar for an event's entry mode: registration sections, or the form's. */
export function consoleNavFor(entryMode: "registration" | "form" = "registration") {
  if (entryMode === "form")
    return CONSOLE_NAV.filter((g) => g.group !== "Registration").map((g) => ({
      ...g,
      items: g.items.filter((i) => !REGISTRATION_ONLY.has(i.path)),
    }));
  return CONSOLE_NAV.filter((g) => g.group !== "Submission form");
}

/** Whether the viewer can make changes in the console section at `path`. */
export function canEditPath(path: string, permissions: readonly Permission[], isAdmin: boolean) {
  const needed = permissionForPath(path);
  if (!needed) return true;
  return needed === "admin" ? isAdmin : permissions.includes(needed);
}

const STORAGE_KEY = "console.nav.open";
/** Sections whose pending count isn't shown in the menu (it read like an unread badge). */
const QUIET_COUNTS = new Set(["participants"]);

export function ConsoleSidebar({
  base,
  orgHref,
  title,
  orgName,
  permissions,
  isAdmin,
  counts = {},
  entryMode = "registration",
}: {
  base: string;
  orgHref: string;
  title: string;
  orgName: string;
  permissions: Permission[];
  isAdmin: boolean;
  /** Pending work per section path, shown as a count. */
  counts?: Record<string, number>;
  /** Form events swap the registration sections for the form's. */
  entryMode?: "registration" | "form";
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const search = useRef<HTMLInputElement>(null);

  const navGroups = useMemo(() => consoleNavFor(entryMode), [entryMode]);
  const href = (path: string) => (path ? `${base}/${path}` : base);
  // The longest matching path wins, so Emails isn't highlighted on Email automation.
  const activePath = useMemo(() => {
    const matches = navGroups
      .flatMap((g) => g.items)
      .map((i) => i.path)
      .filter((p) =>
        p ? pathname === href(p) || pathname.startsWith(`${href(p)}/`) : pathname === base,
      );
    return matches.sort((a, b) => b.length - a.length)[0];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, base, navGroups]);
  const activeGroup = navGroups.find((g) => g.items.some((i) => i.path === activePath))?.group;

  useEffect(() => {
    try {
      setOpen(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}"));
    } catch {}
  }, []);
  useEffect(() => {
    setMobileOpen(false);
    setQuery("");
  }, [pathname]);

  // "/" jumps to the search box, like most tools.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (
        e.key !== "/" ||
        e.metaKey ||
        e.ctrlKey ||
        t.closest("input, textarea, [contenteditable]")
      )
        return;
      e.preventDefault();
      const desktop = window.matchMedia("(min-width: 1024px)").matches;
      if (!desktop) setMobileOpen(true);
      // The nav renders for desktop and phone; focus the copy that's on screen.
      requestAnimationFrame(() =>
        [...document.querySelectorAll<HTMLInputElement>("input[data-nav-search]")]
          .find((el) => el.offsetParent !== null)
          ?.focus(),
      );
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toggle = (group: string) =>
    setOpen((o) => {
      const next = { ...o, [group]: !isOpen(group, o) };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  // Every group starts open; the one you're in always is, and others remember if you closed them.
  function isOpen(group: string, state = open) {
    return !group || group === activeGroup || state[group] !== false;
  }

  const q = query.trim().toLowerCase();
  const results = q
    ? navGroups.flatMap((g) =>
        g.items
          .filter((i) => `${i.label} ${g.group} ${i.keywords ?? ""}`.toLowerCase().includes(q))
          .map((i) => ({ ...i, group: g.group })),
      )
    : [];

  const row = (item: Item, sub?: string) => {
    const active = item.path === activePath;
    const locked = !canEditPath(item.path, permissions, isAdmin);
    return (
      <Link
        href={href(item.path)}
        aria-current={active ? "page" : undefined}
        className={cn(
          "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] transition-colors",
          active
            ? "bg-orange-soft text-paper font-medium"
            : "text-paper/85 hover:bg-ink-3/70 hover:text-paper font-medium",
        )}
      >
        {active ? (
          <span
            aria-hidden="true"
            className="bg-orange absolute inset-y-2 -left-3 w-1 rounded-r-full"
          />
        ) : null}
        <item.Icon
          className={cn(
            "size-5 shrink-0",
            active ? "text-orange" : "text-muted group-hover:text-paper",
          )}
          strokeWidth={1.75}
        />
        <span className="min-w-0 flex-1 truncate">{item.label}</span>
        {sub ? <span className="text-subtle text-[11px]">{sub}</span> : null}
        {counts[item.path] && !QUIET_COUNTS.has(item.path) ? (
          <span className="text-subtle font-mono text-[11px] tabular-nums">
            {counts[item.path]}
          </span>
        ) : null}
        {locked ? <Lock className="text-subtle size-3" aria-label="View only" /> : null}
      </Link>
    );
  };

  const nav = (
    <nav aria-label="Event console" className="flex h-full flex-col">
      <div className="border-line border-b p-4">
        <Link
          href={orgHref}
          className="hover:bg-ink-3/60 flex items-center gap-3 rounded-xl p-2"
          title={`All ${orgName} events`}
        >
          <span className="bg-ink-3 grid size-9 shrink-0 place-items-center rounded-xl">
            <LogoMark className="h-5" />
          </span>
          <span className="min-w-0">
            <span className="text-paper block truncate text-[14px] font-semibold">{title}</span>
            <span className="text-subtle block truncate text-xs">{orgName}</span>
          </span>
        </Link>
        <label className="border-line bg-ink focus-within:border-orange/60 mt-3 flex items-center gap-2 rounded-xl border px-3 py-2">
          <Search className="text-subtle size-4 shrink-0" />
          <input
            ref={search}
            data-nav-search=""
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && results[0]) router.push(href(results[0].path));
              if (e.key === "Escape") {
                setQuery("");
                search.current?.blur();
              }
            }}
            placeholder="Jump to…"
            aria-label="Jump to a section"
            className="text-paper placeholder:text-subtle min-w-0 flex-1 bg-transparent text-sm outline-none"
          />
          <kbd className="border-line text-subtle rounded border px-1 font-sans text-[10px]">/</kbd>
        </label>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4">
        {q ? (
          results.length ? (
            <ul className="space-y-px">
              {results.map((r) => (
                <li key={r.path}>{row(r, r.group)}</li>
              ))}
            </ul>
          ) : (
            <p className="text-subtle px-2.5 py-2 text-[13px]">Nothing matches “{query}”.</p>
          )
        ) : (
          navGroups.map(({ group, items }) => {
            const expanded = isOpen(group);
            const pending = items.reduce(
              (n, i) => n + (QUIET_COUNTS.has(i.path) ? 0 : (counts[i.path] ?? 0)),
              0,
            );
            return (
              <div key={group || "top"} className={group ? "mt-5" : undefined}>
                {group ? (
                  <button
                    type="button"
                    onClick={() => toggle(group)}
                    aria-expanded={expanded}
                    disabled={group === activeGroup}
                    className="text-muted hover:text-paper disabled:hover:text-muted flex w-full items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-bold tracking-[0.12em] uppercase disabled:cursor-default"
                  >
                    <ChevronRight
                      className={cn("size-3.5 transition-transform", expanded && "rotate-90")}
                    />
                    <span className="flex-1 text-left">{group}</span>
                    {!expanded && pending ? (
                      <span
                        className="bg-orange size-1.5 rounded-full"
                        aria-label={`${pending} pending`}
                      />
                    ) : null}
                  </button>
                ) : null}
                {expanded ? (
                  <ul className="mt-1 space-y-0.5">
                    {items.map((item) => (
                      <li key={item.path}>{row(item)}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            );
          })
        )}
      </div>
    </nav>
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        aria-label="Open console menu"
        className="border-line-strong text-paper bg-ink-2 fixed bottom-5 left-5 z-50 grid size-11 place-items-center rounded-lg border shadow-lg lg:hidden"
      >
        <Menu className="size-5" />
      </button>
      <aside className="border-line bg-ink-2 sticky top-0 hidden h-dvh w-72 shrink-0 border-r lg:block">
        {nav}
      </aside>
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            className="bg-ink/70 absolute inset-0"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="bg-ink-2 border-line absolute inset-y-0 left-0 w-80 max-w-[85vw] border-r">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
              className="text-muted hover:text-paper absolute top-4 right-3 z-10 grid size-8 place-items-center rounded-md"
            >
              <X className="size-4" />
            </button>
            {nav}
          </aside>
        </div>
      ) : null}
    </>
  );
}
