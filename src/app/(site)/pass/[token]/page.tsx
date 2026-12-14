import { CheckCircle2, ShieldAlert, Ticket, Undo2 } from "lucide-react";
import type { Metadata } from "next";

import { LocalTime } from "@/components/ui/local-time";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { getPass } from "@/lib/api/passes";
import { consolePath } from "@/lib/routes";

import { passCheckInAction } from "./actions";

export const dynamic = "force-dynamic";
// The token is in the URL: keep it out of search results and Referer headers.
export const metadata: Metadata = {
  title: "Entry pass",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

function Card({ children }: { children: React.ReactNode }) {
  return (
    <section className="pt-28 pb-24 sm:pt-36">
      <Container className="max-w-md">
        <div className="surface rounded-[32px] p-7 text-center sm:p-9">{children}</div>
      </Container>
    </section>
  );
}

/**
 * One URL for both sides of the desk: the holder sees their QR pass; an organizer who
 * scans it (signed in, with participants access to this event) gets the check-in button.
 */
export default async function PassPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  // The API decides who sees the desk view (console access + participants responsibility).
  const view = await getPass(token);

  if (!view) {
    return (
      <Card>
        <ShieldAlert className="text-orange mx-auto size-10" />
        <h1 className="text-paper mt-5 text-2xl font-semibold tracking-tight">
          This pass isn&apos;t valid
        </h1>
        <p className="text-muted mt-2">
          It may have been withdrawn or replaced. Check your latest email from the organizers.
        </p>
      </Card>
    );
  }

  const round = view.pass.roundTitle ?? "Event entry";

  if (view.staff) {
    const { pass, usable, passCode, organizationId } = view;
    const refresh = { organizationId, eventSlug: pass.eventSlug };
    return (
      <Card>
        <p className="text-subtle font-mono text-[11px] uppercase">
          {pass.eventTitle} · {round}
        </p>
        <h1 className="text-paper mt-3 text-2xl font-semibold tracking-tight">{pass.name}</h1>
        <p className="text-muted mt-1 text-sm">
          {pass.email}
          {pass.organisation ? ` · ${pass.organisation}` : ""}
        </p>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          {pass.teamName ? <Badge>{pass.teamName}</Badge> : null}
          <Badge>{passCode}</Badge>
        </div>
        <div className="mt-7">
          {!usable ? (
            <p className="text-orange flex items-center justify-center gap-2 text-sm font-medium">
              <ShieldAlert className="size-4" /> Not approved — don&apos;t admit with this pass
            </p>
          ) : pass.checkedInAt ? (
            <div className="space-y-3">
              <p className="text-success flex items-center justify-center gap-2 text-base font-semibold">
                <CheckCircle2 className="size-5" /> Checked in{" "}
                <LocalTime iso={pass.checkedInAt.toISOString()} />
              </p>
              <ActionForm
                action={passCheckInAction}
                hidden={{ hackathonId: pass.hackathonId, token: pass.token, undo: "1", ...refresh }}
                inlineStatus
              >
                <SubmitButton variant="link" className="text-subtle text-xs">
                  <Undo2 className="size-3.5" /> Undo
                </SubmitButton>
              </ActionForm>
            </div>
          ) : (
            <ActionForm
              action={passCheckInAction}
              hidden={{ hackathonId: pass.hackathonId, token: pass.token, ...refresh }}
            >
              <SubmitButton variant="accent" className="w-full justify-center">
                <CheckCircle2 className="size-4" /> Check in
              </SubmitButton>
            </ActionForm>
          )}
        </div>
        <ButtonLink
          href={`${consolePath(organizationId, pass.hackathonId, "checkin")}${
            pass.roundKey === "event" ? "" : `?round=${pass.roundKey}`
          }`}
          variant="ghost"
          className="mt-5"
        >
          Back to the check-in desk
        </ButtonLink>
      </Card>
    );
  }

  const { pass, passCode } = view;
  return (
    <Card>
      <p className="text-subtle flex items-center justify-center gap-1.5 font-mono text-[11px] uppercase">
        <Ticket className="size-3.5" /> Entry pass
      </p>
      <h1 className="text-paper mt-3 text-2xl font-semibold tracking-tight">{pass.eventTitle}</h1>
      <p className="text-muted mt-1 text-sm">{round}</p>
      {/* eslint-disable-next-line @next/next/no-img-element -- generated per pass, not optimizable */}
      <img
        src={`/api/passes/${pass.token}/qr`}
        alt="Your entry QR code"
        width={260}
        height={260}
        className="mx-auto mt-7 size-[260px] rounded-2xl border border-black/5 bg-white p-2"
      />
      <p className="text-paper mt-5 text-lg font-semibold">{pass.name}</p>
      <p className="text-subtle mt-1 font-mono text-sm tracking-widest">{passCode}</p>
      {pass.checkedInAt ? (
        <p className="text-success mt-5 flex items-center justify-center gap-2 text-sm font-medium">
          <CheckCircle2 className="size-4" /> Checked in{" "}
          <LocalTime iso={pass.checkedInAt.toISOString()} />
        </p>
      ) : (
        <p className="text-muted mt-5 text-sm">
          Show this at the check-in desk. It&apos;s unique to you, so please don&apos;t share it.
        </p>
      )}
    </Card>
  );
}
