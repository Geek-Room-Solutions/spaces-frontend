"use client";

import { CircleAlert, CircleCheck } from "lucide-react";
import Link from "next/link";

import { useMyRegistration } from "./use-my-registration";

/** "You're eligible" / "Not eligible" for the signed-in builder, from their profile. */
export function EligibilityStatus({ slug }: { slug: string }) {
  const mine = useMyRegistration(slug);
  const e = mine?.eligibility;
  if (!e || mine.registration) return null;
  return e.ok ? (
    <p className="bg-success-soft text-paper flex animate-[fade-up_0.4s_var(--ease-out-expo)_both] items-center gap-2.5 rounded-[20px] px-4 py-3.5 text-sm">
      <CircleCheck className="text-success size-4 shrink-0" /> You&apos;re eligible for this
      program.
    </p>
  ) : (
    <p className="bg-orange-soft text-muted flex animate-[fade-up_0.4s_var(--ease-out-expo)_both] items-start gap-2.5 rounded-[20px] px-4 py-3.5 text-sm">
      <CircleAlert className="text-orange mt-0.5 size-4 shrink-0" />
      <span>
        <span className="text-paper font-medium">Not eligible:</span> {e.reason}{" "}
        <Link href="/profile" className="text-orange hover:text-orange-deep font-medium">
          Update profile
        </Link>
      </span>
    </p>
  );
}
