"use client";

import { ArrowUpRight, LayoutDashboard } from "lucide-react";
import { useEffect, useState } from "react";

import { Button, ButtonLink } from "@/components/ui/button";
import { CLOSED_LABEL, type RegistrationTarget } from "@/lib/programs";
import { safeHref } from "@/lib/safe-href";
import { cn } from "@/lib/utils";

import { useMyRegistration } from "./use-my-registration";
import { useMyResult } from "./use-my-result";

/** Events whose round results also reach builders who submitted without registering. */
const RESULT_EVENTS = new Set(["infer-a-thon-superlinked"]);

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
 * Forms are answered in the event's rounds, from that dashboard.
 */
export function RegisterButton({
  target: initial,
  slug,
  className,
  size = "lg",
}: {
  target: RegistrationTarget;
  slug: string;
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const mine = useMyRegistration(slug);
  const target = mine?.target ?? initial;
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => setNow(Date.now()), []);

  const base = cn("w-full sm:w-auto", className);
  const review = mine?.registration?.review;
  const hasResult = useMyResult(slug, RESULT_EVENTS.has(slug) && !review);

  if (!review && hasResult) {
    return (
      <ButtonLink
        href={`/dashboard/${slug}`}
        prefetch={false}
        variant="accent"
        size={size}
        className={base}
      >
        <LayoutDashboard className="size-4" /> See your results
      </ButtonLink>
    );
  }

  if (review) {
    return (
      <ButtonLink
        href={`/dashboard/${slug}`}
        prefetch={false}
        variant="accent"
        size={size}
        className={base}
      >
        <LayoutDashboard className="size-4" /> {DASHBOARD_LABEL[review]}
      </ButtonLink>
    );
  }

  const deadlinePassed =
    target.kind === "platform" && now !== null && now > new Date(target.closesAt).getTime();
  if (target.kind === "closed" || deadlinePassed) {
    return (
      <Button variant="subtle" size={size} disabled className={base}>
        {CLOSED_LABEL[target.kind === "closed" ? target.reason : "deadline"]}
      </Button>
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
      prefetch={false}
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
