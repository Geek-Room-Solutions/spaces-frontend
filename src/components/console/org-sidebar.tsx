"use client";

import { ArrowLeft, BarChart3, Lock, Settings, Users, Zap, type LucideIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

type NavItem = { label: string; hint: string; path: string; Icon: LucideIcon; members?: true };

const ALL_NAV: NavItem[] = [
  { label: "Overview", hint: "Details & analytics", path: "", Icon: BarChart3 },
  { label: "Events", hint: "Live, drafts & past", path: "events", Icon: Zap },
  {
    label: "Users",
    hint: "Members, roles & responsibilities",
    path: "users",
    Icon: Users,
    members: true,
  },
  {
    label: "Settings",
    hint: "Profile, logo & danger zone",
    path: "settings",
    Icon: Settings,
    members: true,
  },
];

/**
 * Left rail for organization screens; collapses to a tab strip on small screens. With limited
 * access (events shared with a non-member) only Overview and Events are listed.
 */
export function OrgSidebar({
  base,
  name,
  logo,
  role,
  limited = false,
}: {
  base: string;
  name: string;
  logo: string | null;
  role: string;
  limited?: boolean;
}) {
  const NAV = limited ? ALL_NAV.filter((n) => !n.members) : ALL_NAV;
  const pathname = usePathname();
  const isActive = (path: string) =>
    path ? pathname.startsWith(`${base}/${path}`) : pathname === base;

  return (
    <>
      <aside className="border-line bg-ink-2 sticky top-16 hidden h-[calc(100dvh-4rem)] w-64 shrink-0 flex-col border-r lg:flex">
        <div className="border-line flex items-center gap-3 border-b px-4 py-4">
          <OrgAvatar name={name} logo={logo} />
          <div className="min-w-0">
            <p className="text-paper truncate text-[13px] font-semibold">{name}</p>
            {limited ? (
              <p className="text-orange flex items-center gap-1 text-[11px] font-medium">
                <Lock className="size-3" /> Limited access
              </p>
            ) : (
              <p className="text-subtle text-[11px] capitalize">{role}</p>
            )}
          </div>
        </div>
        <nav aria-label="Organization" className="flex-1 space-y-px overflow-y-auto p-3">
          {NAV.map(({ label, hint, path, Icon }) => {
            const active = isActive(path);
            return (
              <Link
                key={label}
                href={path ? `${base}/${path}` : base}
                aria-current={active ? "page" : undefined}
                title={hint}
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
                <Icon
                  className={cn("size-5 shrink-0", active ? "text-paper" : "text-subtle")}
                  strokeWidth={1.75}
                />
                {label}
              </Link>
            );
          })}
        </nav>
        <Link
          href="/organizer"
          className="border-line text-subtle hover:text-paper flex items-center gap-2 border-t px-5 py-4 text-xs"
        >
          <ArrowLeft className="size-3.5" /> All organizations
        </Link>
      </aside>

      <nav
        aria-label="Organization"
        className="border-line bg-ink-2 flex gap-1 overflow-x-auto border-b px-4 py-2 lg:hidden"
      >
        {NAV.map(({ label, path, Icon }) => (
          <Link
            key={label}
            href={path ? `${base}/${path}` : base}
            aria-current={isActive(path) ? "page" : undefined}
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-sm",
              isActive(path) ? "bg-ink-3 text-paper font-medium" : "text-muted",
            )}
          >
            <Icon className="size-3.5" /> {label}
          </Link>
        ))}
      </nav>
    </>
  );
}

export function OrgAvatar({
  name,
  logo,
  size = "md",
}: {
  name: string;
  logo: string | null;
  size?: "md" | "lg";
}) {
  const box = size === "lg" ? "size-20 rounded-xl text-2xl" : "size-9 rounded-lg";
  if (logo) {
    return (
      <span className={cn("bg-paper relative block shrink-0 overflow-hidden", box)}>
        <Image src={logo} alt="" fill sizes="80px" className="object-contain p-1" />
      </span>
    );
  }
  return (
    <span className={cn("bg-orange text-ink grid shrink-0 place-items-center font-bold", box)}>
      {name[0]?.toUpperCase()}
    </span>
  );
}
