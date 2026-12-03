"use client";

import { ArrowUpRight, FileCheck2, FileText, LayoutDashboard } from "lucide-react";
import { useEffect, useState } from "react";

import { Button, ButtonLink } from "@/components/ui/button";
import { CLOSED_LABEL, FORM_CLOSED_LABEL, type RegistrationTarget } from "@/lib/programs";
import { safeHref } from "@/lib/safe-href";
import { cn } from "@/lib/utils";

import { useMyRegistration } from "./use-my-registration";

const DASHBOARD_LABEL = {
  approved: "Go to dashboard",
  pending: "Under review · Dashboard",
  rejected: "View status",
  waitlisted: "Waitlisted · Dashboard",
} as const;

/**
 * Register call to action. The program page is cached for everyone, so the button
 * asks the server for the live state (paused, full, closed) and whether this builder
 * is already registered, in which case it links to their dashboard instead.
 *
 * On form events it is the Submit button: it opens the form, and once this builder has
 * submitted, it opens their read-only submission, even after the form closes.
 */
export function RegisterButton({
  target: initial,
  slug,
  className,
  size = "lg",
  form = false,
}: {
  target: RegistrationTarget;
  slug: string;
  className?: string;
  size?: "sm" | "md" | "lg";
  /** The event takes entries through a form (closed states say "Submissions"). */
  form?: boolean;
}) {
  const mine = useMyRegistration(slug);
  const target = mine?.target ?? initial;
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => setNow(Date.now()), []);

  const base = cn("w-full sm:w-auto", className);
  const review = mine?.registration?.review;

  if (mine?.submission) {
    return (
      <ButtonLink href={`/hackathons/${slug}/submit`} variant="accent" size={size} className={base}>
        <FileCheck2 className="size-4" /> View submission
      </ButtonLink>
    );
  }

  if (review) {
    return (
      <ButtonLink href={`/dashboard/${slug}`} variant="accent" size={size} className={base}>
        <LayoutDashboard className="size-4" /> {DASHBOARD_LABEL[review]}
      </ButtonLink>
    );
  }

  const deadlinePassed =
    (target.kind === "platform" || target.kind === "form") &&
    now !== null &&
    now > new Date(target.closesAt).getTime();
  if (target.kind === "closed" || deadlinePassed) {
    return (
      <Button variant="subtle" size={size} disabled className={base}>
        {
          (form ? FORM_CLOSED_LABEL : CLOSED_LABEL)[
            target.kind === "closed" ? target.reason : "deadline"
          ]
        }
      </Button>
    );
  }

  if (target.kind === "form") {
    return (
      <ButtonLink href={target.href} variant="accent" size={size} className={base}>
        <FileText className="size-4" /> Submit
      </ButtonLink>
    );
  }

  // Organizer-supplied registration links must be http(s); anything else is not rendered.
  const href = target.kind === "external" ? safeHref(target.href) : target.href;
  if (!href) {
    return (
      <Button variant="subtle" size={size} disabled className={base}>
        Registration unavailable
      </Button>
    );
  }

  return (
    <ButtonLink
      href={href}
      external={target.kind === "external"}
      variant="accent"
      size={size}
      className={base}
    >
      Register now
      {target.kind === "external" ? <ArrowUpRight className="size-4" /> : null}
    </ButtonLink>
  );
}
