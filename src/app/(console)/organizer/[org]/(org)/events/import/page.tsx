import type { Metadata } from "next";

import { ImportEventForm } from "@/components/console/import-event-form";
import { ConsoleHeader } from "@/components/console/ui";
import type { NewEventPage } from "@/lib/api/console/orgs";
import { consoleGet, orgApiPath } from "@/lib/api/console/read";
import { orgPath } from "@/lib/routes";
import { requireOrgAccess } from "@/server/access";

export const metadata: Metadata = { title: "Import an event" };

/** Bring in an event that's already announced elsewhere, then pick registration or a form. */
export default async function ImportEventPage({ params }: { params: Promise<{ org: string }> }) {
  const { org: orgId } = await params;
  // Below admin → ?denied=1, like the new-event page.
  await requireOrgAccess(orgId, "admin");
  const { org, defaultEmail } = await consoleGet<NewEventPage>(orgApiPath(orgId, "/events/new"), {
    signIn: orgPath(orgId, "events/import"),
  });

  return (
    <div className="max-w-4xl">
      <ConsoleHeader
        title="Import an event"
        description={`For an event already announced elsewhere. Fill in its details, then choose whether people register on Geek Space or answer your form. It's saved as a draft under ${org.name}.`}
      />
      <div className="mt-8">
        <ImportEventForm orgId={org.id} defaultEmail={defaultEmail} />
      </div>
    </div>
  );
}
