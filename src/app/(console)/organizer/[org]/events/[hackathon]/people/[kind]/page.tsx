import { ArrowUpRight, Download } from "lucide-react";
import { PhoneInput } from "@/components/forms/phone-input";
import { EmailComposer } from "@/components/console/email-composer";
import Link from "next/link";
import { notFound } from "next/navigation";

import { RestrictedSection } from "@/components/console/restricted-section";
import { ItemRow } from "@/components/console/item-row";
import { Avatar } from "@/components/console/participant-profile";
import { PhotoField } from "@/components/console/photo-field";
import { RemoveButton } from "@/components/console/remove-button";
import { SelectAll } from "@/components/console/select-all";
import {
  AddPanel,
  Checkbox,
  ConsoleHeader,
  EmptyState,
  Field,
  Input,
  Panel,
  Textarea,
} from "@/components/console/ui";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import type { PeopleData } from "@/lib/api/console/dashboard";
import { consoleGetOrRestricted, hackathonApiPath } from "@/lib/api/console/read";
import type { HackathonPersonRow } from "@/lib/api/console/types";
import { consolePath } from "@/lib/routes";
import { canView, requireHackathonAccess } from "@/server/access";
import {
  addPersonAction,
  emailPeopleAction,
  previewPeopleEmailAction,
  removePersonAction,
  updatePersonAction,
} from "@/server/console/actions/collections";

const KINDS = {
  judge: {
    title: "Judges",
    singular: "judge",
    description:
      "Your judging panel on record. Judging happens offline: export the submissions for them and email the panel from here.",
  },
  mentor: {
    title: "Mentors",
    singular: "mentor",
    description:
      "Mentors on record, listed on every participant's dashboard so teams can reach out. Email them from here.",
  },
  contact: {
    title: "Contacts",
    singular: "contact",
    description: "Points of contact for participants: venue, logistics, support.",
  },
} as const;

type Person = HackathonPersonRow;

function PersonFields({
  idPrefix,
  p,
  kind,
  hackathonId,
}: {
  idPrefix: string;
  p?: Person;
  kind: keyof typeof KINDS;
  hackathonId: string;
}) {
  const id = (n: string) => `${idPrefix}-${n}`;
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <Field label="Photo" className="sm:col-span-2">
        <PhotoField hackathonId={hackathonId} defaultValue={p?.image} name={p?.name} />
      </Field>
      <Field label="Full name" htmlFor={id("name")} required>
        <Input id={id("name")} name="name" maxLength={100} defaultValue={p?.name} />
      </Field>
      <Field label="Email" htmlFor={id("email")} required>
        <Input id={id("email")} name="email" type="email" defaultValue={p?.email} />
      </Field>
      <Field label="Phone" htmlFor={id("phone")} hint="Only your team sees this.">
        <PhoneInput id={id("phone")} defaultValue={p?.phone} />
      </Field>
      <Field label="Role / company" htmlFor={id("industry")}>
        <Input
          id={id("industry")}
          name="industry"
          maxLength={80}
          defaultValue={p?.industry ?? ""}
          placeholder="Staff engineer, Razorpay"
        />
      </Field>
      <Field label="LinkedIn" htmlFor={id("linkedinUrl")}>
        <Input
          id={id("linkedinUrl")}
          name="linkedinUrl"
          type="url"
          defaultValue={p?.linkedinUrl ?? ""}
          placeholder="https://linkedin.com/in/…"
        />
      </Field>
      <Field label="About" htmlFor={id("about")} className="sm:col-span-2">
        <Textarea
          id={id("about")}
          name="about"
          rows={3}
          maxLength={600}
          defaultValue={p?.about ?? ""}
          placeholder="Brief background…"
        />
      </Field>
      {kind !== "contact" ? (
        <div className="sm:col-span-2">
          <Checkbox
            name="showOnPage"
            label="Show on the public event page"
            hint="Listed under Judges & Mentors with their photo, role and LinkedIn."
            defaultChecked={p?.showOnPage}
          />
        </div>
      ) : null}
    </div>
  );
}

export default async function PeoplePage({
  params,
}: {
  params: Promise<{ org: string; hackathon: string; kind: string }>;
}) {
  const { org, hackathon: id, kind } = await params;
  if (!(kind in KINDS)) notFound();
  const k = kind as keyof typeof KINDS;
  const meta = KINDS[k];
  const access = await requireHackathonAccess(org, id);
  if (!canView(access, "program"))
    return <RestrictedSection title={meta.title} permission="program" />;
  const h = access.hackathon;
  const data = await consoleGetOrRestricted<PeopleData>(hackathonApiPath(h.id, `/people/${k}`), {
    query: { orgId: org },
    signIn: consolePath(org, id, `people/${k}`),
  });
  if (!data) return <RestrictedSection title={meta.title} permission="program" />;
  const { people } = data;
  const hid = { hackathonId: h.id };
  const base = consolePath(org, h.id, `people/${k}`);

  return (
    <div className="space-y-6">
      <ConsoleHeader
        title={meta.title}
        description={meta.description}
        actions={
          people.length ? (
            <>
              {k === "judge" ? (
                <Link
                  href={consolePath(org, h.id, "submissions")}
                  className={buttonStyles({ variant: "ghost", size: "sm" })}
                >
                  Submissions for judging <ArrowUpRight className="size-3.5" />
                </Link>
              ) : null}
              {access.viewOnly ? null : (
                <a
                  href={`${base}/export`}
                  className={buttonStyles({ variant: "ghost", size: "sm" })}
                >
                  <Download className="size-3.5" /> Export CSV
                </a>
              )}
            </>
          ) : null
        }
      />
      <AddPanel label={`Add ${meta.singular}`} open={!people.length}>
        <ActionForm
          action={addPersonAction}
          hidden={{ ...hid, kind: k }}
          resetOnSuccess
          className="space-y-4"
        >
          <PersonFields idPrefix="new" kind={k} hackathonId={h.id} />
          <SubmitButton variant="accent">Add {meta.singular}</SubmitButton>
        </ActionForm>
      </AddPanel>

      {people.length ? (
        <Panel
          title={`Email ${meta.title.toLowerCase()}`}
          description="Optional emails require the recipient's recorded consent. Sent from noreply@geekroom.co.in."
        >
          <ActionForm action={emailPeopleAction} hidden={hid} resetOnSuccess className="space-y-4">
            <fieldset>
              <legend className="text-paper mb-2 flex items-center gap-3 text-sm font-medium">
                Recipients
                <label className="text-subtle flex items-center gap-1.5 text-xs font-normal">
                  <SelectAll name="personIds" defaultChecked /> All
                </label>
              </legend>
              <div className="flex flex-wrap gap-2">
                {people.map((p) => (
                  <label
                    key={p.id}
                    className="border-line-strong has-checked:border-orange/60 has-checked:bg-orange-soft text-paper flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-xs"
                  >
                    <input
                      type="checkbox"
                      name="personIds"
                      value={p.id}
                      defaultChecked
                      className="accent-orange size-3.5"
                    />
                    {p.name}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="flex flex-wrap gap-2">
              <EmailComposer
                hackathonId={h.id}
                previewAction={previewPeopleEmailAction}
                selectionName="personIds"
              />
            </div>
          </ActionForm>
        </Panel>
      ) : null}

      {people.length ? (
        <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {people.map((p) => {
            return (
              <ItemRow
                key={p.id}
                edit={
                  <ActionForm
                    action={updatePersonAction}
                    hidden={{ ...hid, personId: p.id }}
                    className="space-y-4"
                  >
                    <PersonFields idPrefix={p.id} p={p} kind={k} hackathonId={h.id} />
                    <SubmitButton variant="ghost">Save</SubmitButton>
                  </ActionForm>
                }
                controls={
                  <RemoveButton
                    action={removePersonAction}
                    hidden={{ ...hid, personId: p.id }}
                    confirm={`Remove ${p.name}?`}
                  />
                }
              >
                <div className="flex items-start gap-4">
                  <Avatar name={p.name} image={p.image} size={14} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-paper font-semibold">{p.name}</p>
                      {p.showOnPage ? <Badge tone="teal">On public page</Badge> : null}
                    </div>
                    <p className="text-subtle flex flex-wrap gap-x-3 text-xs">
                      <a href={`mailto:${p.email}`} className="hover:text-paper truncate">
                        {p.email}
                      </a>
                      {p.phone ? (
                        <a href={`tel:${p.phone}`} className="hover:text-paper">
                          {p.phone}
                        </a>
                      ) : null}
                    </p>
                    {p.industry ? (
                      <p className="text-orange mt-1 text-xs font-medium">{p.industry}</p>
                    ) : null}
                    {p.about ? <p className="text-muted mt-2 text-sm">{p.about}</p> : null}
                  </div>
                </div>
              </ItemRow>
            );
          })}
        </ul>
      ) : (
        <EmptyState title={`No ${meta.title.toLowerCase()} yet`} />
      )}
    </div>
  );
}
