import { asc, eq } from "drizzle-orm";
import { ArrowUpRight } from "lucide-react";
import Image from "next/image";

import { ItemRow } from "@/components/console/item-row";
import { MoveButtons } from "@/components/console/move-buttons";
import { RemoveButton } from "@/components/console/remove-button";
import {
  AddPanel,
  ConsoleHeader,
  EmptyState,
  Field,
  fileInputClass,
  Input,
} from "@/components/console/ui";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { db } from "@/db";
import { sponsor } from "@/db/schema";
import { ViewOnPage } from "@/components/console/view-on-page";
import { requireHackathonAccess } from "@/server/access";
import {
  addSponsorAction,
  removeSponsorAction,
  updateSponsorAction,
} from "@/server/console/actions/content";

type Sponsor = typeof sponsor.$inferSelect;

function SponsorFields({ idPrefix, s }: { idPrefix: string; s?: Sponsor }) {
  const id = (n: string) => `${idPrefix}-${n}`;
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <Field label="Name" htmlFor={id("name")} required>
        <Input id={id("name")} name="name" maxLength={80} defaultValue={s?.name} />
      </Field>
      <Field label="Tier" htmlFor={id("tier")} hint="Sponsors are grouped by tier">
        <Input
          id={id("tier")}
          name="tier"
          maxLength={40}
          defaultValue={s?.tier ?? "Partner"}
          placeholder="Title partner"
        />
      </Field>
      <Field label="Website" htmlFor={id("url")}>
        <Input
          id={id("url")}
          name="url"
          type="url"
          defaultValue={s?.url ?? ""}
          placeholder="https://"
        />
      </Field>
      <Field
        label="Logo"
        htmlFor={id("logo")}
        required={!s}
        hint={s ? "Leave empty to keep the current logo" : "PNG, JPG or WebP"}
      >
        <input
          id={id("logo")}
          name="logo"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className={fileInputClass}
        />
      </Field>
      <Field label="One-liner" htmlFor={id("description")} className="sm:col-span-2">
        <Input
          id={id("description")}
          name="description"
          maxLength={300}
          defaultValue={s?.description}
        />
      </Field>
    </div>
  );
}

export default async function SponsorsPage({
  params,
}: {
  params: Promise<{ org: string; hackathon: string }>;
}) {
  const { org, hackathon: id } = await params;
  const { hackathon: h } = await requireHackathonAccess(org, id);
  const sponsors = await db.query.sponsor.findMany({
    where: eq(sponsor.hackathonId, h.id),
    orderBy: [asc(sponsor.position), asc(sponsor.id)],
  });
  const tiers = [...new Set(sponsors.map((s) => s.tier))];
  const hid = { hackathonId: h.id };

  return (
    <div className="space-y-6">
      <ConsoleHeader
        title="Sponsors"
        description="Listed under Partners & Sponsors on the program page, grouped by tier in this order."
        actions={<ViewOnPage hackathon={h} section="sponsors" />}
      />
      <AddPanel label="Add sponsor" open={!sponsors.length}>
        <ActionForm
          action={addSponsorAction}
          hidden={{ ...hid, position: String(sponsors.length) }}
          resetOnSuccess
          className="space-y-4"
        >
          <SponsorFields idPrefix="new" />
          <SubmitButton variant="accent">Add sponsor</SubmitButton>
        </ActionForm>
      </AddPanel>
      {sponsors.length ? (
        tiers.map((tier) => (
          <section key={tier}>
            <h2 className="text-subtle mb-3 text-xs font-medium">{tier}</h2>
            <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {sponsors.map((s, i) =>
                s.tier === tier ? (
                  <ItemRow
                    key={s.id}
                    edit={
                      <ActionForm
                        action={updateSponsorAction}
                        hidden={{ ...hid, sponsorId: s.id }}
                        className="space-y-4"
                      >
                        <SponsorFields idPrefix={s.id} s={s} />
                        <SubmitButton variant="ghost">Save sponsor</SubmitButton>
                      </ActionForm>
                    }
                    controls={
                      <>
                        <MoveButtons
                          hackathonId={h.id}
                          kind="sponsor"
                          itemId={s.id}
                          index={i}
                          count={sponsors.length}
                        />
                        <RemoveButton
                          action={removeSponsorAction}
                          hidden={{ ...hid, sponsorId: s.id }}
                          confirm={`Remove ${s.name}?`}
                        />
                      </>
                    }
                  >
                    <span className="bg-paper relative grid h-14 place-items-center overflow-hidden rounded-xl">
                      <Image
                        src={s.logo}
                        alt={s.name}
                        width={120}
                        height={40}
                        className="h-8 w-auto object-contain"
                      />
                    </span>
                    <p className="text-paper mt-3 font-semibold">{s.name}</p>
                    {s.description ? (
                      <p className="text-muted mt-1 text-xs">{s.description}</p>
                    ) : null}
                    {s.url ? (
                      <a
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-orange mt-1 inline-flex items-center gap-1 text-xs"
                      >
                        {s.url.replace(/^https?:\/\//, "")} <ArrowUpRight className="size-3" />
                      </a>
                    ) : null}
                  </ItemRow>
                ) : null,
              )}
            </ul>
          </section>
        ))
      ) : (
        <EmptyState title="No sponsors yet" />
      )}
    </div>
  );
}
