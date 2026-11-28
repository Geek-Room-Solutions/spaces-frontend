import type { Metadata } from "next";
import Link from "next/link";

import { createOrganizationAction } from "@/app/(console)/organizer/actions";
import { VerifyEmailNotice } from "@/components/auth/verify-email-notice";
import { ImageField } from "@/components/console/image-field";
import { ConsoleTopbar } from "@/components/console/topbar";
import { ConsoleHeader, Field, Input, Panel, Select, Textarea } from "@/components/console/ui";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { Container } from "@/components/ui/container";
import { requireSession } from "@/lib/auth";

export const metadata: Metadata = { title: "New organization" };

export default async function NewOrganizationPage() {
  const session = await requireSession("/organizer/new");

  return (
    <>
      <ConsoleTopbar crumbs={<Link href="/organizer">Organizations</Link>} />
      <Container className="max-w-2xl py-10 sm:py-14">
        <ConsoleHeader
          title="New organization"
          description="An organization holds your hackathons and your team. You decide what each person you add is responsible for."
        />
        {session.user.emailVerified ? null : (
          <div className="mt-8">
            <VerifyEmailNotice
              email={session.user.email}
              reason="Organizations email participants, so you need a confirmed address to create one."
            />
          </div>
        )}
        <Panel className="mt-8">
          <ActionForm action={createOrganizationAction} className="space-y-5">
            <Field label="Organization name" htmlFor="name" required>
              <Input
                id="name"
                name="name"
                placeholder="Acme Labs"
                minLength={2}
                maxLength={80}
                required
                autoFocus
              />
            </Field>
            <ImageField
              name="logo"
              label="Logo"
              hint="Shown on your events, invitations and the console. Square works best."
              maxMB={1}
            />
            <Field label="Website" htmlFor="website">
              <Input id="website" name="website" type="url" placeholder="https://acme.dev" />
            </Field>
            <Field
              label="Contact email"
              htmlFor="contactEmail"
              hint="Shown to participants who need help."
            >
              <Input
                id="contactEmail"
                name="contactEmail"
                type="email"
                defaultValue={session.user.email}
              />
            </Field>
            <Field
              label="About"
              htmlFor="description"
              required
              hint="Who you are, in a line or two. Shown on your events."
            >
              <Textarea
                id="description"
                name="description"
                rows={3}
                minLength={20}
                maxLength={400}
                required
              />
            </Field>
            <fieldset className="border-line space-y-4 rounded-xl border p-4">
              <legend className="text-paper px-1 text-sm font-medium">
                Invite your team <span className="text-subtle font-normal">(optional)</span>
              </legend>
              <Field
                label="Emails"
                htmlFor="invites"
                hint="Up to 10, separated by commas or new lines. Each gets an email to accept; you can add more later."
              >
                <Textarea
                  id="invites"
                  name="invites"
                  rows={3}
                  maxLength={3000}
                  placeholder={"teammate@college.edu\nfriend@company.com"}
                />
              </Field>
              <Field label="They join as" htmlFor="inviteRole">
                <Select id="inviteRole" name="inviteRole" defaultValue="admin" className="max-w-xs">
                  <option value="admin">Admin: can do everything except manage owners</option>
                  <option value="member">Member: event content and programme only</option>
                </Select>
              </Field>
            </fieldset>
            <SubmitButton variant="accent">Create organization</SubmitButton>
          </ActionForm>
        </Panel>
      </Container>
    </>
  );
}
