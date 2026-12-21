import type { Metadata } from "next";
import Link from "next/link";

import { NewHackathonWizard } from "@/components/console/new-hackathon-wizard";
import { ConsoleHeader } from "@/components/console/ui";
import { orgPath } from "@/lib/routes";
import type { EventTemplate, NewEventPage } from "@/lib/api/console/orgs";
import { consoleGet, orgApiPath } from "@/lib/api/console/read";
import { requireOrgAccess } from "@/server/access";

export const metadata: Metadata = { title: "New event" };

export default async function NewHackathonPage({
  params,
  searchParams,
}: {
  params: Promise<{ org: string }>;
  searchParams: Promise<{ invited?: string }>;
}) {
  const { org: orgId } = await params;
  const { invited: rawInvited } = await searchParams;
  // Only a small count from our own redirect; anything else is ignored.
  const invited = rawInvited && /^\d{1,2}$/.test(rawInvited) ? Number(rawInvited) : null;
  // Below admin → ?denied=1, like the original guard; then the wizard's data.
  await requireOrgAccess(orgId, "admin");
  const { org, userId, defaultEmail } = await consoleGet<NewEventPage>(
    orgApiPath(orgId, "/events/new"),
    { signIn: orgPath(orgId, "events/new") },
  );
  const { templates } = await consoleGet<{ templates: EventTemplate[] }>(
    orgApiPath(orgId, "/events/templates"),
    { signIn: orgPath(orgId, "events/new") },
  ).catch(() => ({ templates: [] as EventTemplate[] }));

  return (
    <div className="max-w-5xl">
      <ConsoleHeader
        title="New event"
        description={`Five quick steps to a draft under ${org.name}. Nothing is listed until it is reviewed and published.`}
      />
      {invited !== null ? (
        <p className="border-line bg-ink-2 text-muted mt-6 rounded-xl border px-4 py-3 text-sm">
          {invited
            ? `Invitations emailed to ${invited} ${invited === 1 ? "person" : "people"}. They join once they accept; track them in `
            : "The invitations couldn't be sent. Resend them from "}
          <Link href={orgPath(org.id, "users")} className="text-orange hover:text-paper">
            Users &amp; roles
          </Link>
          .
        </p>
      ) : null}
      <div className="mt-8">
        <NewHackathonWizard
          orgId={org.id}
          userId={userId}
          defaultEmail={defaultEmail}
          templates={templates}
        />
      </div>
    </div>
  );
}
