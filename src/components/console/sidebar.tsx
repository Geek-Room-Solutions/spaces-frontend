"use client";

import {
  Award,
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
 * Grouped by the job at hand rather than by data type: set the page up, run the schedule, handle
 * people, judge, talk to participants. Paths are unchanged.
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
      { label: "Analytics", path: "analytics", Icon: BarChart3, keywords: "views stats" },
    ],
  },
  {
    group: "Event page",
    items: [
      { label: "Basics", path: "content/basics", Icon: SquarePen, keywords: "title dates venue" },
      {
        label: "Branding",
        path: "content/branding",
        Icon: ImageIcon,
        keywords: "banner logo cover",
      },
      { label: "Page content", path: "content/page", Icon: PanelsTopLeft, keywords: "overview" },
      { label: "Rules & eligibility", path: "content/rules", Icon: ScrollText },
      { label: "Prizes", path: "content/prizes", Icon: Trophy },
      { label: "Sponsors", path: "content/sponsors", Icon: Handshake, keywords: "partners" },
      { label: "FAQs", path: "content/faqs", Icon: HelpCircle, keywords: "questions" },
      { label: "Tracks & themes", path: "tracks", Icon: Layers },
      { label: "Resources", path: "resources", Icon: BookOpen, keywords: "links docs" },
    ],
  },
  {
    group: "Schedule",
    items: [
      { label: "Phases & timeline", path: "phases", Icon: CalendarDays, keywords: "rounds dates" },
      {
        label: "Sessions & workshops",
        path: "events",
        Icon: CalendarClock,
        keywords: "side events",
      },
    ],
  },
  {
    group: "Registrations",
    items: [
      {
        label: "Form & limits",
        path: "registration",
        Icon: ClipboardList,
        keywords: "questions capacity",
      },
      { label: "Participants", path: "participants", Icon: UserRound, keywords: "people approve" },
      { label: "Teams", path: "teams", Icon: Users },
      { label: "Check-in", path: "checkin", Icon: ScanLine, keywords: "qr pass scan" },
    ],
  },
  {
    group: "Judging",
    items: [
      { label: "Submissions", path: "submissions", Icon: FileText, keywords: "projects review" },
      { label: "Results", path: "results", Icon: Medal, keywords: "winners" },
      { label: "Certificates", path: "certificates", Icon: Award },
      { label: "Judges", path: "people/judge", Icon: Gavel },
      { label: "Mentors", path: "people/mentor", Icon: GraduationCap },
    ],
  },
  {
    group: "Outreach",
    items: [
      { label: "Announcements", path: "announcements", Icon: Megaphone },
      { label: "Emails", path: "communications", Icon: Mail, keywords: "communications send" },
      { label: "Email automation", path: "communications/automation", Icon: Timer },
      { label: "Replies", path: "communications/inbox", Icon: Inbox, keywords: "inbox" },
      { label: "Referral links", path: "referrals", Icon: Link2, keywords: "ref utm" },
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

/** Whether the viewer can make changes in the console section at `path`. */
export function canEditPath(path: string, permissions: readonly Permission[], isAdmin: boolean) {
  const needed = permissionForPath(path);
  if (!needed) return true;
  return needed === "admin" ? isAdmin : permissions.includes(needed);
}

const STORAGE_KEY = "console.nav.open";

export function ConsoleSidebar({
  base,
  orgHref,
  title,
  orgName,
  permissions,
  isAdmin,
  counts = {},
}: {
  base: string;
  orgHref: string;
  title: string;
  orgName: string;
  permissions: Permission[];
  isAdmin: boolean;
  /** Pending work per section path, shown as a count. */
  counts?: Record<string, number>;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const search = useRef<HTMLInputElement>(null);

  const href = (path: string) => (path ? `${base}/${path}` : base);
  // The longest matching path wins, so Emails isn't highlighted on Email automation.
  const activePath = useMemo(() => {
    const matches = CONSOLE_NAV.flatMap((g) => g.items)
      .map((i) => i.path)
      .filter((p) =>
        p ? pathname === href(p) || pathname.startsWith(`${href(p)}/`) : pathname === base,
      );
    return matches.sort((a, b) => b.length - a.length)[0];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, base]);
  const activeGroup = CONSOLE_NAV.find((g) => g.items.some((i) => i.path === activePath))?.group;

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
  // The group you're in is always open; others remember what you chose (closed by default).
  function isOpen(group: string, state = open) {
    return !group || group === activeGroup || state[group] === true;
  }

  const q = query.trim().toLowerCase();
  const results = q
    ? CONSOLE_NAV.flatMap((g) =>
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
          "group relative flex items-center gap-3 rounded-md px-2.5 py-2 text-sm transition-colors",
          active
            ? "bg-ink-3 text-paper font-medium"
            : "text-muted hover:bg-ink-3/60 hover:text-paper",
        )}
      >
        {active ? (
          <span
            aria-hidden="true"
            className="bg-orange absolute inset-y-1.5 -left-3 w-0.5 rounded-r"
          />
        ) : null}
        <item.Icon
          className={cn(
            "size-5 shrink-0",
            active ? "text-paper" : "text-subtle group-hover:text-paper",
          )}
          strokeWidth={1.75}
        />
        <span className="min-w-0 flex-1 truncate">{item.label}</span>
        {sub ? <span className="text-subtle text-[11px]">{sub}</span> : null}
        {counts[item.path] ? (
          <span className="bg-orange/15 text-orange rounded px-1.5 text-[11px] font-medium tabular-nums">
            {counts[item.path]}
          </span>
        ) : null}
        {locked ? <Lock className="text-subtle size-3" aria-label="View only" /> : null}
      </Link>
    );
  };

  const nav = (
    <nav aria-label="Event console" className="flex h-full flex-col">
      <div className="border-line border-b p-3">
        <Link
          href={orgHref}
          className="hover:bg-ink-3/60 flex items-center gap-2.5 rounded-md p-1.5"
          title={`All ${orgName} events`}
        >
          <LogoMark className="h-5 shrink-0" />
          <span className="min-w-0">
            <span className="text-paper block truncate text-[13px] font-semibold">{title}</span>
            <span className="text-subtle block truncate text-[11px]">{orgName}</span>
          </span>
        </Link>
        <label className="border-line bg-ink focus-within:border-paper/30 mt-3 flex items-center gap-2 rounded-md border px-2.5 py-1.5">
          <Search className="text-subtle size-3.5 shrink-0" />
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
            className="text-paper placeholder:text-subtle min-w-0 flex-1 bg-transparent text-[13px] outline-none"
          />
          <kbd className="border-line text-subtle rounded border px-1 font-sans text-[10px]">/</kbd>
        </label>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-3">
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
          CONSOLE_NAV.map(({ group, items }) => {
            const expanded = isOpen(group);
            const pending = items.reduce((n, i) => n + (counts[i.path] ?? 0), 0);
            return (
              <div key={group || "top"} className={group ? "mt-3" : undefined}>
                {group ? (
                  <button
                    type="button"
                    onClick={() => toggle(group)}
                    aria-expanded={expanded}
                    disabled={group === activeGroup}
                    className="text-subtle hover:text-paper disabled:hover:text-subtle flex w-full items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium disabled:cursor-default"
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
                  <ul className="mt-0.5 space-y-px">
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
      <aside className="border-line bg-ink-2 sticky top-0 hidden h-dvh w-64 shrink-0 border-r lg:block">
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
          <aside className="bg-ink-2 border-line absolute inset-y-0 left-0 w-72 border-r">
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
