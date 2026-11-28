import { asc, count, eq } from "drizzle-orm";

import { ItemRow } from "@/components/console/item-row";
import { MoveButtons } from "@/components/console/move-buttons";
import { RemoveButton } from "@/components/console/remove-button";
import {
  AddPanel,
  ConsoleHeader,
  EmptyState,
  Field,
  Input,
  Textarea,
} from "@/components/console/ui";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { db } from "@/db";
import { team, track } from "@/db/schema";
import { ViewOnPage } from "@/components/console/view-on-page";
import { requireHackathonAccess } from "@/server/access";
import {
  addTrackAction,
  removeTrackAction,
  updateTrackAction,
} from "@/server/console/actions/collections";

function TrackFields({
  idPrefix,
  t,
}: {
  idPrefix: string;
  t?: { title: string; description: string };
}) {
  return (
    <>
      <Field label="Track name" htmlFor={`${idPrefix}-title`} required>
        <Input
          id={`${idPrefix}-title`}
          name="title"
          maxLength={100}
          defaultValue={t?.title}
          placeholder="AI for healthcare"
        />
      </Field>
      <Field label="Problem statement / description" htmlFor={`${idPrefix}-description`}>
        <Textarea
          id={`${idPrefix}-description`}
          name="description"
          rows={4}
          maxLength={1000}
          defaultValue={t?.description}
        />
      </Field>
    </>
  );
}

export default async function TracksPage({
  params,
}: {
  params: Promise<{ org: string; hackathon: string }>;
}) {
  const { org, hackathon: id } = await params;
  const { hackathon: h } = await requireHackathonAccess(org, id);
  const [tracks, teamCounts] = await Promise.all([
    db.query.track.findMany({
      where: eq(track.hackathonId, h.id),
      orderBy: [asc(track.position), asc(track.id)],
    }),
    db
      .select({ trackId: team.trackId, value: count() })
      .from(team)
      .where(eq(team.hackathonId, h.id))
      .groupBy(team.trackId),
  ]);
  const teamsOn = new Map(teamCounts.map((c) => [c.trackId, c.value]));
  const hid = { hackathonId: h.id };

  return (
    <div className="space-y-6">
      <ConsoleHeader
        title="Tracks & Themes"
        description="Shown in the Themes section of the program page, and teams pick one on their dashboard. Leave empty to show “Revealing soon”."
        actions={<ViewOnPage hackathon={h} section="themes" />}
      />
      <AddPanel label="Add track" open={!tracks.length}>
        <ActionForm
          action={addTrackAction}
          hidden={{ ...hid, position: String(tracks.length) }}
          resetOnSuccess
          className="space-y-4"
        >
          <TrackFields idPrefix="new" />
          <SubmitButton variant="accent">Add track</SubmitButton>
        </ActionForm>
      </AddPanel>
      {tracks.length ? (
        <ul className="space-y-3">
          {tracks.map((t, i) => (
            <ItemRow
              key={t.id}
              edit={
                <ActionForm
                  action={updateTrackAction}
                  hidden={{ ...hid, trackId: t.id }}
                  className="space-y-4"
                >
                  <TrackFields idPrefix={t.id} t={t} />
                  <SubmitButton variant="ghost">Save track</SubmitButton>
                </ActionForm>
              }
              controls={
                <>
                  <MoveButtons
                    hackathonId={h.id}
                    kind="track"
                    itemId={t.id}
                    index={i}
                    count={tracks.length}
                  />
                  <RemoveButton
                    action={removeTrackAction}
                    hidden={{ ...hid, trackId: t.id }}
                    confirm={`Remove ${t.title}? Teams on it keep their place but lose the track.`}
                  />
                </>
              }
            >
              <div className="flex items-start gap-4">
                <span className="text-orange font-mono text-xs">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-paper font-semibold">{t.title}</p>
                  {t.description ? (
                    <p className="text-muted mt-1 text-sm whitespace-pre-line">{t.description}</p>
                  ) : null}
                  <p className="text-subtle mt-2 font-mono text-[11px]">
                    {teamsOn.get(t.id) ?? 0} {teamsOn.get(t.id) === 1 ? "team" : "teams"}
                  </p>
                </div>
              </div>
            </ItemRow>
          ))}
        </ul>
      ) : (
        <EmptyState title="No tracks yet" />
      )}
    </div>
  );
}
