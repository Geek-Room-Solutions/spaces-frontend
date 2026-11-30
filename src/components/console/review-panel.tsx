import { ArrowUpRight, CalendarDays, Check, Lock, MapPin, Tag, Users } from "lucide-react";
import Link from "next/link";

import { Field, Panel, Textarea } from "@/components/console/ui";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import type { HackathonRow } from "@/lib/api/console/types";
import { formatLongRange } from "@/lib/dates";
import { placeLabel } from "@/lib/location";
import { CATEGORY_LABELS } from "@/lib/programs";
import { formatNumber } from "@/lib/utils";
import { submitForReviewAction } from "@/server/console/actions/settings";

type Hackathon = HackathonRow;

export const REVIEW_BADGE: Record<Hackathon["review"], { label: string; tone: BadgeTone }> = {
  not_submitted: { label: "Not submitted", tone: "neutral" },
  pending: { label: "In review", tone: "teal" },
  changes_requested: { label: "Changes requested", tone: "orange" },
  approved: { label: "Approved", tone: "success" },
  rejected: { label: "Not approved", tone: "orange" },
};

const stamp = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Kolkata",
});

/**
 * Platform review for one event, from the host's side: where it stands, the reviewers' note, and
 * the submission form when it can be (re)submitted.
 */
export function ReviewPanel({
  h,
  canAdmin,
  platformAdmin,
  publishesDirectly = platformAdmin,
  blocking,
}: {
  h: Hackathon;
  /** Organization owner/admin: the only people who can submit. */
  canAdmin: boolean;
  /** Platform admins publish without review. */
  platformAdmin: boolean;
  /** Platform admins and the Geek Room team list events without review. */
  publishesDirectly?: boolean;
  /** Required launch-checklist items still open. */
  blocking: string[];
}) {
  const hid = { hackathonId: h.id };
  const badge = REVIEW_BADGE[h.review];
  const place = placeLabel({
    mode: h.mode,
    city: h.city,
    venue: h.venue ?? "",
    cityName: h.cityName ?? undefined,
    region: h.region ?? undefined,
    country: h.country ?? undefined,
  });
  const canSubmit =
    canAdmin &&
    !publishesDirectly &&
    (h.review === "not_submitted" || h.review === "changes_requested");

  return (
    <Panel
      title="Platform review"
      description="The Geek Space team reviews every hosted event before it's listed on the platform."
    >
      <div className="flex flex-wrap items-center gap-3">
        <Badge tone={badge.tone}>{badge.label}</Badge>
        {h.review === "pending" && h.reviewSubmittedAt ? (
          <span className="text-subtle text-xs">Submitted {stamp.format(h.reviewSubmittedAt)}</span>
        ) : null}
        {h.reviewedAt && h.review !== "pending" && h.review !== "not_submitted" ? (
          <span className="text-subtle text-xs">Reviewed {stamp.format(h.reviewedAt)}</span>
        ) : null}
      </div>

      {publishesDirectly && h.review !== "approved" ? (
        <p className="text-muted mt-3 text-sm">
          {platformAdmin
            ? "You're a platform admin, so publishing this event lists it straight away."
            : "You're on the Geek Room team, so publishing this event lists it straight away. No review needed."}
        </p>
      ) : null}
      {!publishesDirectly && (h.review === "not_submitted" || h.review === "changes_requested") ? (
        <p className="text-muted mt-3 text-sm">
          Submit it and the request goes to support@geekroom.co.in. Approved events are listed
          automatically.
        </p>
      ) : null}

      {h.review === "approved" ? (
        <p className="text-muted mt-3 text-sm">
          Approved for listing. Publish or move it back to draft from Visibility at any time.
        </p>
      ) : null}
      {h.review === "pending" ? (
        <p className="text-muted mt-3 text-sm">
          We&apos;ll email you when there&apos;s a decision. Approved events are listed
          automatically.
        </p>
      ) : null}
      {h.review === "rejected" ? (
        <p className="text-muted mt-3 text-sm">
          This event can&apos;t be listed right now. Reply to the review email if you&apos;d like it
          reconsidered; the Geek Space team can reopen it for you to resubmit.
        </p>
      ) : null}

      {h.reviewNote && h.review !== "pending" && h.review !== "not_submitted" ? (
        <div className="border-line bg-ink-3 mt-4 rounded-xl border p-4">
          <p className="text-subtle text-xs font-medium">Note from the reviewers</p>
          <p className="text-paper mt-1 text-sm whitespace-pre-line">{h.reviewNote}</p>
        </div>
      ) : null}

      {h.review === "pending" && canAdmin && !publishesDirectly ? (
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <span
            aria-disabled="true"
            className="border-line-strong bg-ink-3 text-muted inline-flex cursor-not-allowed items-center gap-1.5 rounded-lg border px-4 py-2 text-[13px] font-medium"
          >
            <Check className="text-success size-3.5" /> Request sent
          </span>
          <span className="text-subtle inline-flex items-center gap-1.5 text-xs">
            <Lock className="size-3" /> Locked until the Geek Space team responds.
          </span>
        </div>
      ) : null}

      {canSubmit ? (
        <ActionForm action={submitForReviewAction} hidden={hid} className="mt-5 space-y-5">
          {/* What reviewers will see, straight from the event: nothing is asked twice. */}
          <div className="border-line bg-ink-3/60 rounded-xl border p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-subtle text-xs font-medium">You&apos;re submitting</p>
                <p className="text-paper mt-1 truncate font-semibold">{h.title}</p>
                {h.tagline ? <p className="text-muted truncate text-sm">{h.tagline}</p> : null}
              </div>
              <Link
                href={`/preview/${h.id}`}
                target="_blank"
                className="border-line-strong text-muted hover:text-paper inline-flex shrink-0 items-center gap-1 rounded-lg border px-3 py-1.5 text-xs"
              >
                Preview <ArrowUpRight className="size-3" />
              </Link>
            </div>
            <ul className="text-muted mt-3 grid grid-cols-1 gap-x-5 gap-y-1.5 text-[13px] sm:grid-cols-2">
              <li className="flex items-center gap-2">
                <CalendarDays className="text-orange size-3.5 shrink-0" />
                {formatLongRange(h.startDate.toISOString(), h.endDate.toISOString())}
              </li>
              <li className="flex items-center gap-2 capitalize">
                <MapPin className="text-orange size-3.5 shrink-0" />
                {h.mode === "online" ? (h.onlinePlatform ?? "Online") : `${place} · ${h.mode}`}
              </li>
              <li className="flex items-center gap-2">
                <Tag className="text-orange size-3.5 shrink-0" />
                {h.categories.map((c) => CATEGORY_LABELS[c]).join(", ") || "—"}
              </li>
              <li className="flex items-center gap-2">
                <Users className="text-orange size-3.5 shrink-0" />
                {h.capacity ? `${formatNumber(h.capacity)} seats` : "No seat limit"}
                {h.participation === "team" ? ` · teams of ${h.teamMin}–${h.teamMax}` : ""}
              </li>
            </ul>
          </div>
          <Field label="Note to the reviewers" htmlFor="review-message">
            <Textarea
              id="review-message"
              name="message"
              rows={3}
              maxLength={1500}
              placeholder="Optional: anything we should know about this event."
              defaultValue={h.reviewRequest?.message ?? ""}
            />
          </Field>
          {blocking.length ? (
            <p className="text-muted text-xs">
              Finish the launch checklist first: {blocking.join(", ")}.
            </p>
          ) : null}
          <div className="flex flex-wrap items-center gap-3">
            <SubmitButton variant="accent" size="sm" disabled={blocking.length > 0}>
              {h.review === "changes_requested" ? "Resubmit for review" : "Submit for review"}
            </SubmitButton>
            <span className="text-subtle text-xs">
              You can send it once. By submitting you confirm it follows the community guidelines.
            </span>
          </div>
        </ActionForm>
      ) : null}
    </Panel>
  );
}
