import { LinksField } from "@/components/console/links-field";
import { ConsoleHeader, Field, Input, Panel, Select } from "@/components/console/ui";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { siteConfig } from "@/config/site";
import { LocationFields } from "@/components/console/location-fields";
import { GATHERING_FORMATS, HACKATHON_TYPES } from "@/lib/location";
import { CATEGORY_LABELS } from "@/lib/programs";
import { PRIZE_CURRENCIES, PRIZE_POOL_MAX } from "@/lib/prize-pool";
import { toLocalInput } from "@/lib/utils";
import { ViewOnPage } from "@/components/console/view-on-page";
import { getContentPage } from "@/lib/api/console/content";
import { saveBasicsAction } from "@/server/console/actions/content";
import { DateCheck } from "@/components/console/date-check";
import { AudienceFields } from "@/components/console/audience-fields";

export default async function BasicsPage({
  params,
}: {
  params: Promise<{ org: string; hackathon: string }>;
}) {
  const { org, hackathon: id } = await params;
  const { hackathon: h, organization: o } = await getContentPage(org, id, "/content");
  // Once an event has been published, its prize pool can only go up.
  const locked = h.publishedAt !== null && h.prizePoolAmount !== null;
  // Hackathon types, plus any older format this event already uses so it stays editable.
  const typeOptions: [string, string][] = [
    ...HACKATHON_TYPES.map((t) => [t.value, t.label] as [string, string]),
    ...GATHERING_FORMATS.map((f) => [f, CATEGORY_LABELS[f]] as [string, string]),
    ...h.categories
      .filter(
        (c) =>
          !HACKATHON_TYPES.some((t) => t.value === c) &&
          !(GATHERING_FORMATS as readonly string[]).includes(c),
      )
      .map((c) => [c, `${CATEGORY_LABELS[c]} (older format)`] as [string, string]),
  ];

  return (
    <div className="space-y-6">
      <ConsoleHeader
        title="Basics"
        description="The facts shown in the program page header and on every card."
        actions={<ViewOnPage hackathon={h} />}
      />
      <ActionForm action={saveBasicsAction} hidden={{ hackathonId: h.id }} className="space-y-6">
        <Panel title="Identity">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field label="Name" htmlFor="title" required>
              <Input id="title" name="title" defaultValue={h.title} maxLength={100} />
            </Field>
            <Field
              label="Page URL"
              htmlFor="slug"
              hint={`${siteConfig.url.replace(/^https?:\/\//, "")}/hackathons/…`}
            >
              <Input id="slug" name="slug" defaultValue={h.slug} maxLength={60} />
            </Field>
            <Field label="Tagline" htmlFor="tagline" className="sm:col-span-2">
              <Input id="tagline" name="tagline" defaultValue={h.tagline} maxLength={140} />
            </Field>
            <Field
              label="Shown as organised by"
              htmlFor="organizerLabel"
              hint={`Defaults to ${o.name}`}
            >
              <Input
                id="organizerLabel"
                name="organizerLabel"
                defaultValue={h.organizerLabel ?? ""}
                maxLength={80}
              />
            </Field>
            <Field
              label="Prize pool"
              htmlFor="prizeAmount"
              required={locked}
              hint={
                locked
                  ? `Published at ${h.prizePool ?? "no cash prize"}: it can go up, not down.`
                  : h.prizePoolAmount === null && h.prizePool
                    ? `Currently shown as "${h.prizePool}". Enter an amount to replace it.`
                    : "Total cash prizes, 0 if none. Once published it can only go up."
              }
            >
              <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-2">
                <Select
                  id="prizeCurrency"
                  name="prizeCurrency"
                  aria-label="Currency"
                  defaultValue={h.prizePoolCurrency ?? ""}
                  // The currency is fixed once a prize pool is published.
                  disabled={locked}
                >
                  <option value="" disabled>
                    Currency
                  </option>
                  {PRIZE_CURRENCIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </Select>
                {locked ? (
                  <input type="hidden" name="prizeCurrency" value={h.prizePoolCurrency ?? ""} />
                ) : null}
                <Input
                  id="prizeAmount"
                  name="prizeAmount"
                  type="number"
                  inputMode="numeric"
                  min={locked ? (h.prizePoolAmount ?? 0) : 0}
                  max={PRIZE_POOL_MAX}
                  step={1}
                  required={locked}
                  defaultValue={h.prizePoolAmount ?? ""}
                />
              </div>
            </Field>
            <Field label="Format / type" htmlFor="category">
              <Select id="category" name="category" defaultValue={h.categories[0]}>
                {typeOptions.map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Also tag as" htmlFor="secondCategory">
              <Select
                id="secondCategory"
                name="secondCategory"
                defaultValue={h.categories[1] ?? ""}
              >
                <option value="">Nothing else</option>
                {typeOptions.map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        </Panel>

        <Panel title="Where it happens">
          <LocationFields
            defaults={{
              mode: h.mode,
              country: h.country,
              region: h.region,
              cityName: h.cityName,
              venue: h.venue,
              onlinePlatform: h.onlinePlatform,
            }}
          />
        </Panel>

        <Panel
          title="Who can join"
          description="Sets how registrations are described and how analytics are laid out."
        >
          <AudienceFields defaults={{ audience: h.audience, audienceCountry: h.audienceCountry }} />
        </Panel>

        <Panel
          title="When it runs"
          description="When the event itself happens (first round to finale), in India Standard Time. Registration dates are set in Registration; search engines and AI answers read these as the event dates."
        >
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field label="Starts" htmlFor="startDate" required>
              <Input
                id="startDate"
                name="startDate"
                type="datetime-local"
                defaultValue={toLocalInput(h.startDate)}
              />
            </Field>
            <Field label="Ends" htmlFor="endDate" required>
              <Input
                id="endDate"
                name="endDate"
                type="datetime-local"
                defaultValue={toLocalInput(h.endDate)}
              />
            </Field>
          </div>
          <DateCheck start="startDate" end="endDate" className="mt-4" />
        </Panel>

        <Panel title="Participation">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            <Field label="Participants" htmlFor="participation">
              <Select id="participation" name="participation" defaultValue={h.participation}>
                <option value="team">Teams</option>
                <option value="individual">Individuals</option>
              </Select>
            </Field>
            <Field label="Min team size" htmlFor="teamMin">
              <Input
                id="teamMin"
                name="teamMin"
                type="number"
                min={1}
                max={10}
                defaultValue={h.teamMin}
              />
            </Field>
            <Field label="Max team size" htmlFor="teamMax">
              <Input
                id="teamMax"
                name="teamMax"
                type="number"
                min={1}
                max={10}
                defaultValue={h.teamMax}
              />
            </Field>
            <Field label="Support email" htmlFor="contactEmail">
              <Input
                id="contactEmail"
                name="contactEmail"
                type="email"
                defaultValue={h.contactEmail ?? ""}
              />
            </Field>
            <Field
              label="Communication channels"
              hint="WhatsApp, Discord, Telegram or Slack invites. Approved participants see them in the Channels tab of their dashboard; the first one is also used in community emails."
              className="sm:col-span-2"
            >
              <LinksField
                name="communityChannels"
                defaultValue={h.communityChannels ?? []}
                labelPlaceholder="WhatsApp group"
                max={8}
                note="channels"
              />
            </Field>
            <Field
              label="External registration link"
              htmlFor="externalUrl"
              hint="Only if registration happens on Luma, Unstop or similar."
              className="sm:col-span-2"
            >
              <Input
                id="externalUrl"
                name="externalUrl"
                type="url"
                defaultValue={h.externalUrl ?? ""}
              />
            </Field>
          </div>
        </Panel>

        <SubmitButton variant="accent">Save basics</SubmitButton>
      </ActionForm>
    </div>
  );
}
