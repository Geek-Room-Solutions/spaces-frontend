import { asc, eq } from "drizzle-orm";
import { ArrowUpRight } from "lucide-react";

import { ItemRow } from "@/components/console/item-row";
import { RemoveButton } from "@/components/console/remove-button";
import {
  AddPanel,
  ConsoleHeader,
  EmptyState,
  Field,
  Input,
  Select,
  Textarea,
} from "@/components/console/ui";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { Badge } from "@/components/ui/badge";
import { db } from "@/db";
import { sideEvent } from "@/db/schema";
import { formatStamp } from "@/lib/dates";
import { toLocalInput } from "@/lib/utils";
import { requireHackathonAccess } from "@/server/access";
import {
  addEventAction,
  removeEventAction,
  updateEventAction,
} from "@/server/console/actions/collections";
import { DateCheck } from "@/components/console/date-check";

type SideEvent = typeof sideEvent.$inferSelect;

function EventFields({
  idPrefix,
  e,
  within,
}: {
  idPrefix: string;
  e?: SideEvent;
  within?: { start: string; end: string };
}) {
  const id = (n: string) => `${idPrefix}-${n}`;
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <Field label="Title" htmlFor={id("title")} required className="sm:col-span-2">
        <Input
          id={id("title")}
          name="title"
          maxLength={120}
          defaultValue={e?.title}
          placeholder="Workshop: shipping with Bifrost"
        />
      </Field>
      <Field label="Starts (IST)" htmlFor={id("startsAt")} required>
        <Input
          id={id("startsAt")}
          name="startsAt"
          type="datetime-local"
          defaultValue={toLocalInput(e?.startsAt)}
        />
      </Field>
      <Field label="Ends (IST)" htmlFor={id("endsAt")}>
        <Input
          id={id("endsAt")}
          name="endsAt"
          type="datetime-local"
          defaultValue={e?.endsAt ? toLocalInput(e.endsAt) : ""}
        />
      </Field>
      <DateCheck start="startsAt" end="endsAt" within={within} className="sm:col-span-2" />
      <Field label="Mode" htmlFor={id("mode")}>
        <Select id={id("mode")} name="mode" defaultValue={e?.mode ?? "online"}>
          <option value="online">Online</option>
          <option value="offline">Offline</option>
          <option value="hybrid">Hybrid</option>
        </Select>
      </Field>
      <Field label="Join link or venue map" htmlFor={id("link")}>
        <Input
          id={id("link")}
          name="link"
          type="url"
          defaultValue={e?.link ?? ""}
          placeholder="https://meet…"
        />
      </Field>
      <Field label="Description" htmlFor={id("description")} className="sm:col-span-2">
        <Textarea
          id={id("description")}
          name="description"
          rows={3}
          maxLength={600}
          defaultValue={e?.description ?? ""}
        />
      </Field>
    </div>
  );
}

export default async function OtherEventsPage({
  params,
}: {
  params: Promise<{ org: string; hackathon: string }>;
}) {
  const { org, hackathon: id } = await params;
  const { hackathon: h } = await requireHackathonAccess(org, id);
  const within = { start: h.startDate.toISOString(), end: h.endDate.toISOString() };
  const items = await db.query.sideEvent.findMany({
    where: eq(sideEvent.hackathonId, h.id),
    orderBy: [asc(sideEvent.startsAt)],
  });
  const now = new Date();
  const isOver = (e: SideEvent) => (e.endsAt ?? e.startsAt) < now;
  const groups = [
    { title: "Upcoming & live", items: items.filter((e) => !isOver(e)) },
    { title: "Past", items: items.filter(isOver) },
  ].filter((g) => g.items.length);
  const hid = { hackathonId: h.id };

  return (
    <div className="space-y-6">
      <ConsoleHeader
        title="Other Events"
        description="Workshops, AMAs, office hours and socials that run alongside the main phases. Participants see them, with join links, on their dashboard."
      />
      <AddPanel label="Add event" open={!items.length}>
        <ActionForm action={addEventAction} hidden={hid} resetOnSuccess className="space-y-4">
          <EventFields idPrefix="new" within={within} />
          <SubmitButton variant="accent">Add event</SubmitButton>
        </ActionForm>
      </AddPanel>
      {groups.length ? (
        groups.map((g) => (
          <section key={g.title}>
            <h2 className="text-subtle mb-3 text-xs font-medium">
              {g.title} · {g.items.length}
            </h2>
            <ul className="space-y-3">
              {g.items.map((e) => {
                const live = e.startsAt <= now && !isOver(e);
                return (
                  <ItemRow
                    key={e.id}
                    className={isOver(e) ? "opacity-70" : undefined}
                    edit={
                      <ActionForm
                        action={updateEventAction}
                        hidden={{ ...hid, eventId: e.id }}
                        className="space-y-4"
                      >
                        <EventFields idPrefix={e.id} e={e} within={within} />
                        <SubmitButton variant="ghost">Save event</SubmitButton>
                      </ActionForm>
                    }
                    controls={
                      <RemoveButton
                        action={removeEventAction}
                        hidden={{ ...hid, eventId: e.id }}
                        confirm={`Remove ${e.title}?`}
                      />
                    }
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-subtle font-mono text-[11px]">
                        {formatStamp(e.startsAt.toISOString())}
                        {e.endsAt ? ` → ${formatStamp(e.endsAt.toISOString())}` : ""}
                      </p>
                      <Badge className="capitalize">{e.mode}</Badge>
                      {live ? <Badge tone="success">Live now</Badge> : null}
                    </div>
                    <p className="text-paper mt-1 font-semibold">{e.title}</p>
                    {e.description ? (
                      <p className="text-muted mt-1 text-sm">{e.description}</p>
                    ) : null}
                    {e.link ? (
                      <a
                        href={e.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-orange mt-2 inline-flex items-center gap-1 text-xs"
                      >
                        {e.link.replace(/^https?:\/\//, "").slice(0, 60)}
                        <ArrowUpRight className="size-3" />
                      </a>
                    ) : null}
                  </ItemRow>
                );
              })}
            </ul>
          </section>
        ))
      ) : (
        <EmptyState title="No side events yet">
          Kick-off calls, workshops and mentor office hours keep teams engaged between phases.
        </EmptyState>
      )}
    </div>
  );
}
