import { Building2, Clock3, MailWarning } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";

import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { siteConfig } from "@/config/site";
import { verifiedEmail } from "@/lib/admin-emails";
import { findInviteByToken } from "@/lib/api/invites";
import { getSession } from "@/lib/auth";

import { respondInviteAction } from "./actions";

export const dynamic = "force-dynamic";
// The token is in the URL: keep it out of search results and Referer headers.
export const metadata: Metadata = {
  title: "Invitation",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

const ROLE_LABEL = { owner: "an owner", admin: "an admin", member: "a member" } as const;

/** "naman@example.com" → "na***@example.com", so a forwarded link doesn't reveal the address. */
function mask(email: string) {
  const [name, domain] = email.split("@");
  return `${name!.slice(0, 2)}***@${domain}`;
}

function Card({ children }: { children: React.ReactNode }) {
  return (
    <section className="pt-32 pb-24 sm:pt-40">
      <Container className="max-w-xl">
        <div className="surface rounded-[32px] p-7 text-center sm:p-10">{children}</div>
      </Container>
    </section>
  );
}

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const invite = await findInviteByToken(token);

  if (!invite) {
    return (
      <Card>
        <MailWarning className="text-orange mx-auto size-10" />
        <h1 className="text-paper mt-5 text-2xl font-semibold tracking-tight">
          This invitation isn&apos;t valid
        </h1>
        <p className="text-muted mt-2">
          It may have been accepted, declined, cancelled or replaced by a newer link. Ask the
          organization to send you a new invitation.
        </p>
        <ButtonLink href="/organizer" variant="ghost" className="mt-7">
          Go to the organizer console
        </ButtonLink>
      </Card>
    );
  }

  const header = (
    <>
      <span className="bg-ink-3 mx-auto grid size-16 place-items-center overflow-hidden rounded-2xl">
        {invite.organizationLogo ? (
          <Image
            src={invite.organizationLogo}
            alt=""
            width={64}
            height={64}
            className="size-full object-contain p-2"
          />
        ) : (
          <Building2 className="text-paper size-7" />
        )}
      </span>
      <p className="text-subtle mt-5 text-sm">
        {invite.inviterName
          ? `${invite.inviterName} invited you to join`
          : "You're invited to join"}
      </p>
      <h1 className="text-paper mt-1 text-3xl font-semibold tracking-[-0.03em] text-balance">
        {invite.organizationName}
      </h1>
      <p className="text-muted mt-2">
        as {ROLE_LABEL[invite.role]}, to help run its events on {siteConfig.name}.
      </p>
    </>
  );

  if (invite.expired) {
    return (
      <Card>
        {header}
        <p className="bg-orange-soft text-paper mt-7 flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm">
          <Clock3 className="text-orange size-4" /> This invitation has expired. Ask them to resend
          it.
        </p>
      </Card>
    );
  }

  const session = await getSession();
  const here = `/invite/${token}`;
  if (!session) {
    return (
      <Card>
        {header}
        <p className="text-muted mt-7 text-sm">
          Sign in with <span className="text-paper font-medium">{mask(invite.email)}</span> to
          accept.
        </p>
        <ButtonLink
          href={`/auth?redirect=${encodeURIComponent(here)}`}
          variant="accent"
          className="mt-4"
        >
          Sign in to respond
        </ButtonLink>
      </Card>
    );
  }

  if (!session.user.emailVerified) {
    return (
      <Card>
        {header}
        <p className="text-muted mt-7 text-sm">
          Confirm your email address first, then come back to this link.
        </p>
      </Card>
    );
  }

  if (verifiedEmail(session.user) !== invite.email) {
    return (
      <Card>
        {header}
        <p className="bg-orange-soft text-paper mt-7 rounded-2xl px-4 py-3 text-sm">
          This invitation was sent to <span className="font-medium">{mask(invite.email)}</span>, but
          you&apos;re signed in as <span className="font-medium">{session.user.email}</span>. Sign
          out and sign in with the invited address to accept.
        </p>
      </Card>
    );
  }

  return (
    <Card>
      {header}
      <ActionForm
        action={respondInviteAction}
        hidden={{ inviteId: invite.id, token }}
        className="mt-8 flex flex-col items-center gap-3"
      >
        <div className="flex flex-wrap justify-center gap-3">
          <SubmitButton name="answer" value="accept" variant="accent" size="lg">
            Accept invitation
          </SubmitButton>
          <SubmitButton name="answer" value="decline" variant="ghost" size="lg">
            Decline
          </SubmitButton>
        </div>
      </ActionForm>
      <p className="text-subtle mt-5 text-xs">
        Signed in as {session.user.email}. Expires{" "}
        {invite.expiresAt.toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          timeZone: "Asia/Kolkata",
        })}
        .
      </p>
    </Card>
  );
}
