import { Copy } from "lucide-react";

import { AccessLevelBadge, AccessLevelFields } from "@/components/console/access-level";
import { RemoveButton } from "@/components/console/remove-button";
import { ConsoleHeader, Field, Input, Panel } from "@/components/console/ui";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { Badge } from "@/components/ui/badge";
import type { SettingsPage as SettingsData } from "@/lib/api/console/judging";
import { consoleGet, eventPagePath } from "@/lib/api/console/read";
import { consolePath } from "@/lib/routes";
import { ReviewPanel } from "@/components/console/review-panel";
import {
  addCollaboratorAction,
  deleteHackathonAction,
  duplicateHackathonAction,
  removeCollaboratorAction,
  setStatusAction,
} from "@/server/console/actions/settings";

export default async function SettingsPage({
  params,
}: {
  params: Promise<{ org: string; hackathon: string }>;
}) {
  const { org, hackathon: id } = await params;
  const {
    hackathon: h,
    organization: o,
    canAdmin,
    collaborators,
    readiness,
    platformAdmin,
    publishesDirectly,
  } = await consoleGet<SettingsData>(eventPagePath(org, id, "/settings"), {
    signIn: consolePath(org, id, "settings"),
  });
  const blocking = readiness.filter((r) => r.required && !r.done);
  // Hosts list an event once the platform approved it; admins and the Geek Room team don't wait.
  const direct = publishesDirectly ?? platformAdmin;
  const canList = h.review === "approved" || direct;
  const hid = { hackathonId: h.id };

  return (
    <div className="space-y-6">
      <ConsoleHeader title="Publish & access" />

      <Panel
        title="Visibility"
        description="Drafts are only visible to your team. Archived hackathons disappear from listings."
      >
        <div className="flex flex-wrap items-center gap-3">
          <Badge tone={h.status === "published" ? "success" : "neutral"} className="capitalize">
            {h.status}
          </Badge>
          {canAdmin ? (
            <ActionForm action={setStatusAction} hidden={hid} inlineStatus>
              {h.status !== "published" && canList ? (
                <SubmitButton
                  name="status"
                  value="published"
                  variant="accent"
                  size="sm"
                  disabled={blocking.length > 0}
                >
                  Publish
                </SubmitButton>
              ) : null}
              {h.status !== "draft" ? (
                <SubmitButton name="status" value="draft" variant="ghost" size="sm">
                  Move to draft
                </SubmitButton>
              ) : null}
              {h.status !== "archived" ? (
                <SubmitButton name="status" value="archived" variant="subtle" size="sm">
                  Archive
                </SubmitButton>
              ) : null}
            </ActionForm>
          ) : (
            <p className="text-subtle text-xs">Only {o.name} admins can change visibility.</p>
          )}
        </div>
        {h.status !== "published" && !canList ? (
          <p className="text-muted mt-3 text-xs">
            Publishing unlocks once the event is approved in Platform review below.
          </p>
        ) : null}
        {blocking.length && canList ? (
          <p className="text-muted mt-3 text-xs">
            To publish: {blocking.map((b) => b.label.toLowerCase()).join(", ")}.
          </p>
        ) : null}
      </Panel>

      <ReviewPanel
        h={h}
        canAdmin={canAdmin}
        publishesDirectly={direct}
        platformAdmin={platformAdmin}
        blocking={blocking.map((b) => b.label.toLowerCase())}
      />

      <Panel
        title="Collaborators"
        description={`${o.name} members get access from the organization's Users page. Add outside people (a partner, agency or college fest team) to just this event. They see ${o.name} with limited access, with only this event inside, and get an email explaining their access.`}
      >
        {collaborators.length ? (
          <ul className="divide-line mb-4 divide-y">
            {collaborators.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span className="min-w-0 space-y-1.5">
                  <span className="text-paper block text-sm">{c.email}</span>
                  <AccessLevelBadge level={c.accessLevel} />
                </span>
                <span className="flex items-center gap-2">
                  {c.userId ? (
                    <Badge tone="success">Joined</Badge>
                  ) : (
                    <Badge tone="teal">Invited</Badge>
                  )}
                  {canAdmin ? (
                    <RemoveButton
                      action={removeCollaboratorAction}
                      hidden={{ ...hid, collaboratorId: c.id }}
                      confirm={`Remove ${c.email}?`}
                    />
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
        ) : null}
        {canAdmin ? (
          <ActionForm
            action={addCollaboratorAction}
            hidden={hid}
            resetOnSuccess
            className="border-line space-y-4 border-t pt-4"
          >
            <Input
              name="email"
              type="email"
              placeholder="collaborator@example.com"
              aria-label="Email"
            />
            <AccessLevelFields idPrefix="collab" />
            <p className="text-subtle text-xs">
              Adding an email that already has access changes their access level and emails them
              about it.
            </p>
            <SubmitButton variant="accent">Give access</SubmitButton>
          </ActionForm>
        ) : null}
      </Panel>

      {canAdmin ? (
        <Panel
          title="Duplicate"
          description="Running it again next year? Copy the page, timeline, forms, tracks, prizes, sponsors, resources and people into a new draft. Registrations and submissions stay here."
        >
          <ActionForm
            action={duplicateHackathonAction}
            hidden={hid}
            confirm={`Create a draft copy of ${h.title}?`}
          >
            <SubmitButton variant="ghost">
              <Copy className="size-3.5" /> Duplicate as draft
            </SubmitButton>
          </ActionForm>
        </Panel>
      ) : null}

      {canAdmin ? (
        <Panel title="Danger zone" className="border-red-400/30">
          <ActionForm
            action={deleteHackathonAction}
            hidden={hid}
            confirm="This permanently deletes the hackathon, registrations and submissions. Continue?"
            className="space-y-4"
          >
            <Field label={`Type "${h.title}" to delete it`} htmlFor="confirmTitle">
              <Input id="confirmTitle" name="confirmTitle" autoComplete="off" />
            </Field>
            <SubmitButton variant="subtle" className="text-red-300">
              Delete hackathon
            </SubmitButton>
          </ActionForm>
        </Panel>
      ) : null}
    </div>
  );
}
