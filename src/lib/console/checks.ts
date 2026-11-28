/**
 * Plain checks behind the organizer console's link checker and date checker. No I/O: callers pass
 * what they already loaded, so the same rules run on the server (health page) and in the browser
 * (inline field hints).
 */

export type Severity = "error" | "warning" | "info";

export type Issue = {
  severity: Severity;
  /** One line, written for the organizer: what's wrong and what to do. */
  message: string;
  /** Console section (relative path) where it's fixed. */
  fix?: string;
};

export type LinkVerdict = { severity: Severity; message: string } | null;

const PRIVATE_HOST =
  /^(localhost|127\.\d+\.\d+\.\d+|0\.0\.0\.0|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|\[::1\])$/i;

/**
 * What's wrong with a link people will click, or null when it looks fine. Format only: whether
 * the page actually loads is checked separately, in the browser.
 */
export function checkUrl(raw: string | null | undefined): LinkVerdict {
  const value = (raw ?? "").trim();
  if (!value) return null;
  if (/\s/.test(value)) return { severity: "error", message: "Links can't contain spaces." };
  if (/^h?t?t?p?s?:?\/\/?$/i.test(value))
    return { severity: "error", message: "Link is incomplete." };
  if (/^(htp|htps|hhtp|htttp|https?\/\/|https?:\/[^/])/i.test(value))
    return { severity: "error", message: "The https:// at the start is mistyped." };
  if (!/^[a-z][a-z0-9+.-]*:/i.test(value))
    return { severity: "error", message: "Start the link with https://" };

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return { severity: "error", message: "This isn't a valid link." };
  }
  if (url.protocol !== "https:" && url.protocol !== "http:")
    return { severity: "error", message: "Use a web link (https://…)." };
  if (PRIVATE_HOST.test(url.hostname))
    return { severity: "error", message: "This link only works on your own computer." };
  if (!url.hostname.includes(".") || /\.$/.test(url.hostname) || /\.\./.test(url.hostname))
    return { severity: "error", message: "The domain looks incomplete." };
  if (/^w{4,}\./i.test(url.hostname))
    return { severity: "error", message: "Check the domain: it has too many w's." };
  if (/[.,;:)\]]$/.test(value))
    return {
      severity: "warning",
      message: "Ends with punctuation that was probably copied by mistake.",
    };
  if (url.protocol === "http:")
    return { severity: "warning", message: "Use https:// so browsers don't warn people." };
  if (
    /docs\.google\.com\/(document|spreadsheets|presentation|forms)\//.test(value) &&
    /\/edit\b/.test(url.pathname)
  )
    return {
      severity: "warning",
      message: "This is a Google edit link. Share a view link unless people should edit it.",
    };
  return null;
}

/** Same checks for something typed into an email field. */
export function checkEmail(raw: string | null | undefined): LinkVerdict {
  const value = (raw ?? "").trim();
  if (!value) return null;
  if (/\s/.test(value))
    return { severity: "error", message: "Email addresses can't contain spaces." };
  if (!/^[^@]+@[^@]+\.[a-z]{2,}$/i.test(value))
    return { severity: "error", message: "This doesn't look like an email address." };
  return null;
}

export type DatedItem = { title: string; startsAt: Date; endsAt: Date | null };

export type DateInput = {
  status: "draft" | "published" | "archived";
  startDate: Date;
  endDate: Date;
  registrationDeadline: Date | null;
  phases: DatedItem[];
  sideEvents?: DatedItem[];
};

const DAY = 86_400_000;
const short = (d: Date) =>
  d.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });

/**
 * Problems in an event's dates: things that are impossible (errors), things that are probably a
 * typo or stale (warnings), and things worth knowing (info).
 */
export function checkEventDates(input: DateInput, now = new Date()): Issue[] {
  const issues: Issue[] = [];
  const { startDate: start, endDate: end, registrationDeadline: deadline } = input;
  const basics = "content/basics";

  if (end <= start) {
    issues.push({ severity: "error", message: "The event ends before it starts.", fix: basics });
  } else if (end.getTime() - start.getTime() > 180 * DAY) {
    issues.push({
      severity: "warning",
      message: `The event runs for ${Math.round((end.getTime() - start.getTime()) / DAY)} days. Check the year.`,
      fix: basics,
    });
  }
  if (start.getTime() - now.getTime() > 400 * DAY) {
    issues.push({
      severity: "warning",
      message: `The event starts more than a year away (${short(start)}). Check the year.`,
      fix: basics,
    });
  }

  if (deadline) {
    if (deadline > end) {
      issues.push({
        severity: "error",
        message: "Registrations close after the event has ended.",
        fix: basics,
      });
    }
    if (input.status === "published" && deadline < now && end > now) {
      issues.push({
        severity: "info",
        message: `Registrations closed on ${short(deadline)}.`,
        fix: basics,
      });
    }
  }

  if (input.status === "published" && end < now) {
    issues.push({
      severity: "warning",
      message: "The event has ended but is still published. Archive it to take it off listings.",
      fix: "settings",
    });
  }
  if (input.status === "draft" && start < now && end > now) {
    issues.push({
      severity: "warning",
      message: "The start date has passed and this is still a draft.",
      fix: basics,
    });
  }

  const checkItems = (items: DatedItem[], kind: string, fix: string) => {
    const seen = new Set<string>();
    for (const item of items) {
      const name = `${kind} "${item.title}"`;
      const key = item.title.trim().toLowerCase();
      if (seen.has(key))
        issues.push({ severity: "warning", message: `${name} appears twice.`, fix });
      seen.add(key);
      if (item.endsAt && item.endsAt <= item.startsAt) {
        issues.push({ severity: "error", message: `${name} ends before it starts.`, fix });
        continue;
      }
      // A day either side is normal (registration opening early, results the morning after).
      if (
        item.startsAt.getTime() < start.getTime() - 60 * DAY ||
        (item.endsAt ?? item.startsAt).getTime() > end.getTime() + DAY
      ) {
        issues.push({
          severity: "warning",
          message: `${name} falls outside the event dates (${short(item.startsAt)}).`,
          fix,
        });
      }
    }
  };
  checkItems(input.phases, "Phase", "phases");
  checkItems(input.sideEvents ?? [], "Session", "events");

  if (input.status !== "archived" && input.phases.length === 0) {
    issues.push({
      severity: "info",
      message: "No phases yet. Add a timeline so people know what happens when.",
      fix: "phases",
    });
  }

  const order: Record<Severity, number> = { error: 0, warning: 1, info: 2 };
  return issues.sort((a, b) => order[a.severity] - order[b.severity]);
}

export type LinkRef = {
  url: string;
  /** Where it appears, e.g. "Sponsor · Bifrost". */
  label: string;
  /** Console section where it's edited. */
  fix: string;
  kind: "url" | "email";
};

/** Every http(s) link inside free text (overview, rules, FAQs…). */
export function linksInText(value: unknown): string[] {
  const text = typeof value === "string" ? value : JSON.stringify(value ?? "");
  const found = text.match(/https?:\/\/[^\s"'<>\\)\]]+/g) ?? [];
  return [...new Set(found.map((u) => u.replace(/[.,;:]+$/, "")))];
}

export type CheckedLink = LinkRef & { verdict: LinkVerdict };

/** Runs the format checks over every link. */
export function checkLinks(links: LinkRef[]): CheckedLink[] {
  return links
    .filter((l) => l.url.trim())
    .map((l) => ({ ...l, verdict: l.kind === "email" ? checkEmail(l.url) : checkUrl(l.url) }));
}
