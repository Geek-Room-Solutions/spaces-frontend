import { ArrowUpRight, MessagesSquare } from "lucide-react";

import { SectionCard } from "@/components/hackathon/section-card";
import { safeHref } from "@/lib/safe-href";

import { PanelNotice } from "./panel-notice";

/** The platform a channel link points at, for its caption. */
const PLATFORMS: [RegExp, string][] = [
  [/(^|\.)(chat\.)?whatsapp\.com$|(^|\.)wa\.me$/, "WhatsApp"],
  [/(^|\.)discord\.(gg|com)$/, "Discord"],
  [/(^|\.)(t\.me|telegram\.(me|org))$/, "Telegram"],
  [/(^|\.)slack\.com$/, "Slack"],
  [/(^|\.)linkedin\.com$/, "LinkedIn"],
  [/(^|\.)(x|twitter)\.com$/, "X"],
  [/(^|\.)instagram\.com$/, "Instagram"],
  [/(^|\.)(youtube\.com|youtu\.be)$/, "YouTube"],
];

function platformOf(url: string) {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return PLATFORMS.find(([re]) => re.test(host))?.[1] ?? host.replace(/^www\./, "");
  } catch {
    return "";
  }
}

/** The channels tab: where participants talk to each other and the organisers. */
export function ChannelsPanel({ channels }: { channels: { label: string; url: string }[] }) {
  const links = channels
    .map((c) => ({ ...c, href: safeHref(c.url) }))
    .filter((c): c is typeof c & { href: string } => Boolean(c.href));
  if (!links.length) {
    return (
      <PanelNotice Icon={MessagesSquare} title="No channels yet">
        The organisers will add the event&apos;s WhatsApp, Discord or other groups here.
      </PanelNotice>
    );
  }

  return (
    <SectionCard
      id="channels"
      eyebrow="Stay in the loop"
      title="Communication channels"
      description="Join these to get updates, find teammates and talk to the organisers."
      className="sm:p-8"
    >
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {links.map((c) => (
          <li key={c.href}>
            <a
              href={c.href}
              target="_blank"
              rel="noopener noreferrer"
              className="group bg-ink-3/50 hover:border-orange/50 flex items-center gap-4 rounded-[22px] border border-transparent p-5 transition-colors"
            >
              <span className="bg-orange/15 text-orange grid size-11 shrink-0 place-items-center rounded-2xl">
                <MessagesSquare className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="text-paper block truncate font-semibold tracking-tight">
                  {c.label}
                </span>
                <span className="text-subtle block truncate text-[13px]">{platformOf(c.href)}</span>
              </span>
              <span className="text-orange flex items-center gap-1 text-sm font-medium">
                Join
                <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </a>
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}
