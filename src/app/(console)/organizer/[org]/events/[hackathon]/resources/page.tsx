import { asc, eq } from "drizzle-orm";
import { ArrowUpRight } from "lucide-react";

import { ItemRow } from "@/components/console/item-row";
import { MoveButtons } from "@/components/console/move-buttons";
import { RemoveButton } from "@/components/console/remove-button";
import { AddPanel, ConsoleHeader, EmptyState, Field, Input } from "@/components/console/ui";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { db } from "@/db";
import { resource } from "@/db/schema";
import { requireHackathonAccess } from "@/server/access";
import {
  addResourceAction,
  removeResourceAction,
  updateResourceAction,
} from "@/server/console/actions/collections";

function ResourceFields({
  idPrefix,
  r,
}: {
  idPrefix: string;
  r?: { title: string; url: string; description: string | null };
}) {
  const id = (n: string) => `${idPrefix}-${n}`;
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <Field label="Title" htmlFor={id("title")} required>
        <Input
          id={id("title")}
          name="title"
          maxLength={120}
          defaultValue={r?.title}
          placeholder="Discord server"
        />
      </Field>
      <Field label="Link" htmlFor={id("url")} required>
        <Input id={id("url")} name="url" type="url" defaultValue={r?.url} placeholder="https://" />
      </Field>
      <Field label="Description" htmlFor={id("description")} className="sm:col-span-2">
        <Input
          id={id("description")}
          name="description"
          maxLength={400}
          defaultValue={r?.description ?? ""}
        />
      </Field>
    </div>
  );
}

export default async function ResourcesPage({
  params,
}: {
  params: Promise<{ org: string; hackathon: string }>;
}) {
  const { org, hackathon: id } = await params;
  const { hackathon: h } = await requireHackathonAccess(org, id);
  const items = await db.query.resource.findMany({
    where: eq(resource.hackathonId, h.id),
    orderBy: [asc(resource.position), asc(resource.id)],
  });
  const hid = { hackathonId: h.id };

  return (
    <div className="space-y-6">
      <ConsoleHeader
        title="Resources"
        description="Starter kits, API docs, Discord, datasets. Participants see these, in this order, on their dashboard."
      />
      <AddPanel label="Add resource" open={!items.length}>
        <ActionForm
          action={addResourceAction}
          hidden={{ ...hid, position: String(items.length) }}
          resetOnSuccess
          className="space-y-4"
        >
          <ResourceFields idPrefix="new" />
          <SubmitButton variant="accent">Add resource</SubmitButton>
        </ActionForm>
      </AddPanel>
      {items.length ? (
        <ul className="space-y-3">
          {items.map((r, i) => (
            <ItemRow
              key={r.id}
              edit={
                <ActionForm
                  action={updateResourceAction}
                  hidden={{ ...hid, resourceId: r.id }}
                  className="space-y-4"
                >
                  <ResourceFields idPrefix={r.id} r={r} />
                  <SubmitButton variant="ghost">Save resource</SubmitButton>
                </ActionForm>
              }
              controls={
                <>
                  <MoveButtons
                    hackathonId={h.id}
                    kind="resource"
                    itemId={r.id}
                    index={i}
                    count={items.length}
                  />
                  <RemoveButton
                    action={removeResourceAction}
                    hidden={{ ...hid, resourceId: r.id }}
                    confirm={`Remove ${r.title}?`}
                  />
                </>
              }
            >
              <a href={r.url} target="_blank" rel="noopener noreferrer" className="group block">
                <span className="text-paper group-hover:text-orange flex items-center gap-1 font-semibold">
                  {r.title} <ArrowUpRight className="size-3.5" />
                </span>
                <span className="text-subtle block truncate text-xs">{r.url}</span>
                {r.description ? (
                  <span className="text-muted mt-1 block text-sm">{r.description}</span>
                ) : null}
              </a>
            </ItemRow>
          ))}
        </ul>
      ) : (
        <EmptyState title="No resources yet">
          Add the links teams ask for first: Discord, starter repo, API keys, judging guide.
        </EmptyState>
      )}
    </div>
  );
}
