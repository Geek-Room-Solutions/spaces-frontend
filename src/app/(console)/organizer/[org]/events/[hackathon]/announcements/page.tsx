import { and, asc, desc, eq } from "drizzle-orm";
import { Pin, PinOff } from "lucide-react";
import { AnnouncementPublish } from "@/components/console/announcement-publish";
import { ItemRow } from "@/components/console/item-row";
import { RemoveButton } from "@/components/console/remove-button";
import {
  Checkbox,
  ConsoleHeader,
  EmptyState,
  Field,
  Input,
  Panel,
  Select,
  Textarea,
} from "@/components/console/ui";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { Badge } from "@/components/ui/badge";
import { db } from "@/db";
import { announcement, phase, track } from "@/db/schema";
import { formatStamp } from "@/lib/dates";
import { requireHackathonAccess } from "@/server/access";
import {
  deleteAnnouncementAction,
  pinAnnouncementAction,
  publishAnnouncementAction,
  updateAnnouncementAction,
} from "@/server/console/actions/manage";
import { audienceSizes } from "@/server/console/teams";

const AUDIENCE = {
  everyone: "Everyone registered",
  approved: "Selected participants",
  pending: "Pending review",
  shortlisted: "Shortlisted teams",
  round: "One round",
  track: "One track",
} as const;

type Announcement = typeof announcement.$inferSelect;

function AnnouncementFields({
  idPrefix,
  a,
  tracks,
  rounds,
  sizes,
}: {
  idPrefix: string;
  a?: Announcement;
  tracks: { id: string; title: string }[];
  rounds: { id: string; title: string }[];
  sizes: Awaited<ReturnType<typeof audienceSizes>>;
}) {
  const id = (n: string) => `${idPrefix}-${n}`;
  return (
    <div className="space-y-4">
      <Field label="Title" htmlFor={id("title")} required>
        <Input
          id={id("title")}
          name="title"
          maxLength={140}
          defaultValue={a?.title}
          placeholder="Problem statements are live"
        />
      </Field>
      <Field label="Message" htmlFor={id("body")} required hint="Plain text; line breaks are kept.">
        <Textarea id={id("body")} name="body" rows={6} maxLength={5000} defaultValue={a?.body} />
      </Field>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Who sees it" htmlFor={id("audience")}>
          <Select id={id("audience")} name="audience" defaultValue={a?.audience ?? "everyone"}>
            {(Object.keys(AUDIENCE) as (keyof typeof AUDIENCE)[])
              .filter((k) => (k !== "track" || tracks.length) && (k !== "round" || rounds.length))
              .map((k) => (
                <option key={k} value={k}>
                  {AUDIENCE[k]}
                  {k !== "track" && k !== "round" ? ` (${sizes[k]})` : ""}
                </option>
              ))}
          </Select>
        </Field>
        {rounds.length ? (
          <Field label="Round" htmlFor={id("audienceRoundId")} hint="Only for “One round”">
            <Select
              id={id("audienceRoundId")}
              name="audienceRoundId"
              defaultValue={a?.audienceRoundId ?? ""}
            >
              <option value="">—</option>
              {rounds.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title} ({sizes.rounds[r.id] ?? 0})
                </option>
              ))}
            </Select>
          </Field>
        ) : null}
        {tracks.length ? (
          <Field label="Track" htmlFor={id("audienceTrackId")} hint="Only for “One track”">
            <Select
              id={id("audienceTrackId")}
              name="audienceTrackId"
              defaultValue={a?.audienceTrackId ?? ""}
            >
              <option value="">—</option>
              {tracks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} ({sizes.tracks[t.id] ?? 0})
                </option>
              ))}
            </Select>
          </Field>
        ) : null}
      </div>
      <Checkbox name="pinned" label="Pin to the top of dashboards" defaultChecked={a?.pinned} />
    </div>
  );
}

export default async function AnnouncementsPage({
  params,
}: {
  params: Promise<{ org: string; hackathon: string }>;
}) {
  const { org, hackathon: id } = await params;
  const { hackathon: h } = await requireHackathonAccess(org, id);
  const [items, tracks] = await Promise.all([
    db.query.announcement.findMany({
      where: eq(announcement.hackathonId, h.id),
      orderBy: [desc(announcement.pinned), desc(announcement.createdAt)],
    }),
    db.query.track.findMany({
      where: eq(track.hackathonId, h.id),
      orderBy: [asc(track.position)],
      columns: { id: true, title: true },
    }),
  ]);
  const rounds = await db.query.phase.findMany({
    where: and(eq(phase.hackathonId, h.id), eq(phase.acceptsSubmissions, true)),
    orderBy: [asc(phase.position), asc(phase.startsAt)],
    columns: { id: true, title: true },
  });
  const sizes = await audienceSizes(
    h.id,
    tracks.map((t) => t.id),
    rounds.map((r) => r.id),
  );
  const roundName = new Map(rounds.map((r) => [r.id, r.title]));
  const trackName = new Map(tracks.map((t) => [t.id, t.title]));
  const hid = { hackathonId: h.id };

  return (
    <div className="space-y-6">
      <ConsoleHeader
        title="Announcements"
        description="Updates appear on participants' dashboards, pinned ones first. Tick email to also send it to everyone in the audience."
      />
      <Panel title="New announcement">
        <ActionForm
          action={publishAnnouncementAction}
          hidden={hid}
          resetOnSuccess
          className="space-y-4"
        >
          <AnnouncementFields idPrefix="new" tracks={tracks} rounds={rounds} sizes={sizes} />
          <AnnouncementPublish sizes={sizes} />
        </ActionForm>
      </Panel>

      {items.length ? (
        <ul className="space-y-3">
          {items.map((a) => (
            <ItemRow
              key={a.id}
              className={a.pinned ? "border-orange/40" : undefined}
              edit={
                <ActionForm
                  action={updateAnnouncementAction}
                  hidden={{ ...hid, announcementId: a.id }}
                  className="space-y-4"
                >
                  <AnnouncementFields
                    idPrefix={a.id}
                    a={a}
                    tracks={tracks}
                    rounds={rounds}
                    sizes={sizes}
                  />
                  <p className="text-subtle text-xs">
                    Edits update dashboards; no new email is sent.
                  </p>
                  <SubmitButton variant="ghost">Save</SubmitButton>
                </ActionForm>
              }
              controls={
                <>
                  <ActionForm
                    action={pinAnnouncementAction}
                    hidden={{ ...hid, announcementId: a.id, pinned: a.pinned ? "0" : "1" }}
                  >
                    <SubmitButton
                      variant="link"
                      aria-label={a.pinned ? "Unpin" : "Pin"}
                      className="text-subtle hover:text-paper grid size-8 place-items-center"
                    >
                      {a.pinned ? <PinOff className="size-3.5" /> : <Pin className="size-3.5" />}
                    </SubmitButton>
                  </ActionForm>
                  <RemoveButton
                    action={deleteAnnouncementAction}
                    hidden={{ ...hid, announcementId: a.id }}
                    confirm="Delete this announcement from participant dashboards?"
                  />
                </>
              }
            >
              <div className="flex flex-wrap items-center gap-2">
                {a.pinned ? (
                  <Badge tone="orange">
                    <Pin className="size-3" /> Pinned
                  </Badge>
                ) : null}
                <Badge>
                  {a.audience === "track"
                    ? `Track: ${trackName.get(a.audienceTrackId ?? "") ?? "removed"}`
                    : a.audience === "round"
                      ? `Round: ${roundName.get(a.audienceRoundId ?? "") ?? "removed"}`
                      : AUDIENCE[a.audience]}
                </Badge>
                <span className="text-subtle font-mono text-[11px]">
                  {formatStamp(a.createdAt.toISOString())}
                  {a.emailQueued || a.emailed
                    ? ` · emailed to ${Math.max(a.emailQueued, a.emailed)}`
                    : ""}
                  {a.updatedAt ? " · edited" : ""}
                </span>
              </div>
              <p className="text-paper mt-2 font-semibold">{a.title}</p>
              <p className="text-muted mt-2 text-sm whitespace-pre-line">{a.body}</p>
            </ItemRow>
          ))}
        </ul>
      ) : (
        <EmptyState title="Nothing announced yet">
          Kick off with the schedule, Discord link and what to submit.
        </EmptyState>
      )}
    </div>
  );
}
