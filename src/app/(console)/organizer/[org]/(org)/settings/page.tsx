import type { Metadata } from "next";

import {
  deleteOrganizationAction,
  leaveOrganizationAction,
  updateOrganizationAction,
  uploadOrgLogoAction,
} from "@/app/(console)/organizer/actions";
import { OrgAvatar } from "@/components/console/org-sidebar";
import {
  ConsoleHeader,
  Field,
  fileInputClass,
  Input,
  Panel,
  Textarea,
} from "@/components/console/ui";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { atLeast, requireOrgAccess } from "@/server/access";

export const metadata: Metadata = { title: "Organization settings" };

export default async function OrgSettingsPage({ params }: { params: Promise<{ org: string }> }) {
  const { org: orgId } = await params;
  const { org, role } = await requireOrgAccess(orgId);
  const canAdmin = atLeast(role, "admin");
  const hidden = { orgId: org.id };

  return (
    <div className="max-w-4xl space-y-6">
      <ConsoleHeader
        title="Settings"
        description={
          canAdmin
            ? "How your organization appears to your team and on hackathon pages."
            : "Only owners and admins can change these settings."
        }
      />

      <Panel title="Profile">
        <ActionForm action={updateOrganizationAction} hidden={hidden} className="space-y-4">
          <fieldset disabled={!canAdmin} className="space-y-4">
            <Field label="Name" htmlFor="org-name" required>
              <Input
                id="org-name"
                name="name"
                minLength={2}
                maxLength={80}
                required
                defaultValue={org.name}
              />
            </Field>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Website" htmlFor="org-website">
                <Input
                  id="org-website"
                  name="website"
                  type="url"
                  placeholder="https://"
                  defaultValue={org.website ?? ""}
                />
              </Field>
              <Field label="Contact email" htmlFor="org-email">
                <Input
                  id="org-email"
                  name="contactEmail"
                  type="email"
                  defaultValue={org.contactEmail ?? ""}
                />
              </Field>
            </div>
            <Field
              label="About"
              htmlFor="org-about"
              required={Boolean(org.description)}
              hint="One or two lines about who you are."
            >
              <Textarea
                id="org-about"
                name="description"
                rows={3}
                maxLength={400}
                required={Boolean(org.description)}
                defaultValue={org.description ?? ""}
              />
            </Field>
          </fieldset>
          {canAdmin ? <SubmitButton variant="accent">Save profile</SubmitButton> : null}
        </ActionForm>
      </Panel>

      <Panel title="Logo" description="Square PNG, JPG or WebP, up to 4 MB.">
        <div className="flex flex-wrap items-center gap-6">
          <OrgAvatar name={org.name} logo={org.logo} size="lg" />
          {canAdmin ? (
            <>
              <ActionForm
                action={uploadOrgLogoAction}
                hidden={hidden}
                resetOnSuccess
                className="min-w-60 flex-1 space-y-4"
              >
                <input
                  type="file"
                  name="file"
                  accept="image/png,image/jpeg,image/webp"
                  aria-label="Logo"
                  className={fileInputClass}
                />
                <SubmitButton variant="ghost">Upload logo</SubmitButton>
              </ActionForm>
            </>
          ) : null}
        </div>
      </Panel>

      {/* The owner can't leave; they can delete the organization instead. */}
      {role !== "owner" ? (
        <Panel title="Leave organization" description="You'll lose access to its hackathons.">
          <ActionForm
            action={leaveOrganizationAction}
            hidden={hidden}
            confirm={`Leave ${org.name}?`}
          >
            <SubmitButton variant="ghost">Leave {org.name}</SubmitButton>
          </ActionForm>
        </Panel>
      ) : null}

      {role === "owner" ? (
        <Panel
          title="Delete organization"
          description="Only possible once every hackathon has been deleted. This can't be undone."
          className="border-red-400/30"
        >
          <ActionForm
            action={deleteOrganizationAction}
            hidden={hidden}
            confirm={`Permanently delete ${org.name}?`}
            className="space-y-4"
          >
            <Field label={`Type "${org.name}" to confirm`} htmlFor="confirmName">
              <Input id="confirmName" name="confirmName" autoComplete="off" />
            </Field>
            <SubmitButton variant="subtle" className="text-red-300">
              Delete organization
            </SubmitButton>
          </ActionForm>
        </Panel>
      ) : null}
    </div>
  );
}
