import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

import { ItemRow } from "@/components/console/item-row";
import { MoveButtons } from "@/components/console/move-buttons";
import { RemoveButton } from "@/components/console/remove-button";
import { SortableList } from "@/components/console/sortable-list";
import { AddPanel, ConsoleHeader, EmptyState, Field, Input, Select } from "@/components/console/ui";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { getContentPage } from "@/lib/api/console/content";
import type { PrizeRow } from "@/lib/api/console/types";
import type { PrizeIcon } from "@/lib/prize-pool";
import { consolePath } from "@/lib/routes";
import {
  addPrizeAction,
  removePrizeAction,
  updatePrizeAction,
} from "@/server/console/actions/content";

const ICONS = {
  cash: "Cash",
  credits: "Credits",
  certificate: "Certificate",
  swag: "Swag",
  job: "Job / internship",
  other: "Other",
};

type Prize = PrizeRow & { icon: PrizeIcon };

function PrizeFields({ idPrefix, p }: { idPrefix: string; p?: Prize }) {
  const id = (n: string) => `${idPrefix}-${n}`;
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <Field label="Prize" htmlFor={id("title")} required>
        <Input
          id={id("title")}
          name="title"
          maxLength={100}
          defaultValue={p?.title}
          placeholder="First place"
        />
      </Field>
      <Field label="Value" htmlFor={id("value")} required>
        <Input
          id={id("value")}
          name="value"
          maxLength={60}
          defaultValue={p?.value}
          placeholder="₹1,00,000"
        />
      </Field>
      <Field label="Type" htmlFor={id("icon")}>
        <Select id={id("icon")} name="icon" defaultValue={p?.icon ?? "cash"}>
          {Object.entries(ICONS).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Winners" htmlFor={id("winners")} hint='e.g. "Top 3 teams"'>
        <Input id={id("winners")} name="winners" maxLength={60} defaultValue={p?.winners ?? ""} />
      </Field>
      <Field label="Sponsored by" htmlFor={id("sponsor")}>
        <Input id={id("sponsor")} name="sponsor" maxLength={80} defaultValue={p?.sponsor ?? ""} />
      </Field>
      <Field label="Description" htmlFor={id("description")}>
        <Input
          id={id("description")}
          name="description"
          maxLength={400}
          defaultValue={p?.description}
        />
      </Field>
    </div>
  );
}

export default async function PrizesPage({
  params,
}: {
  params: Promise<{ org: string; hackathon: string }>;
}) {
  const { org, hackathon: id } = await params;
  const page = await getContentPage(org, id, "/content/prizes");
  const h = page.hackathon;
  const prizes = page.prizes as Prize[];
  const hid = { hackathonId: h.id };

  return (
    <div className="space-y-6">
      <ConsoleHeader
        title="Prizes"
        description={
          h.prizePool
            ? `Headline prize pool: ${h.prizePool} (edit in Basics). Listed on the page in this order.`
            : "Set a headline prize pool in Basics. Prizes are listed on the page in this order."
        }
        actions={
          prizes.length ? (
            <Link
              href={consolePath(org, h.id, "results")}
              className="border-line-strong text-paper hover:bg-ink-3 inline-flex min-h-9 items-center gap-1.5 rounded-xl border px-3.5 text-[13px] font-medium transition-colors"
            >
              Declare winners <ArrowUpRight className="size-3" />
            </Link>
          ) : null
        }
      />
      <AddPanel label="Add prize" open={!prizes.length}>
        <ActionForm
          action={addPrizeAction}
          hidden={{ ...hid, position: String(prizes.length) }}
          resetOnSuccess
          className="space-y-4"
        >
          <PrizeFields idPrefix="new" />
          <SubmitButton variant="accent">Add prize</SubmitButton>
        </ActionForm>
      </AddPanel>
      {prizes.length ? (
        <SortableList
          hackathonId={h.id}
          kind="prize"
          ids={prizes.map((p) => p.id)}
          className="grid grid-cols-1 gap-3 lg:grid-cols-2"
        >
          {prizes.map((p, i) => (
            <ItemRow
              key={p.id}
              as="div"
              className="h-full"
              edit={
                <ActionForm
                  action={updatePrizeAction}
                  hidden={{ ...hid, prizeId: p.id }}
                  className="space-y-4"
                >
                  <PrizeFields idPrefix={p.id} p={p} />
                  <SubmitButton variant="ghost">Save prize</SubmitButton>
                </ActionForm>
              }
              controls={
                <>
                  <MoveButtons
                    hackathonId={h.id}
                    kind="prize"
                    itemId={p.id}
                    index={i}
                    count={prizes.length}
                  />
                  <RemoveButton
                    action={removePrizeAction}
                    hidden={{ ...hid, prizeId: p.id }}
                    confirm={`Remove ${p.title}? Winners declared for it are removed too.`}
                  />
                </>
              }
            >
              <p className="text-paper text-2xl font-semibold tracking-[-0.02em] tabular-nums">
                {p.value}
              </p>
              <p className="text-paper text-sm font-semibold">{p.title}</p>
              {p.description ? <p className="text-muted mt-1 text-sm">{p.description}</p> : null}
              <p className="text-subtle mt-2 font-mono text-[11px]">
                {[ICONS[p.icon], p.winners, p.sponsor && `by ${p.sponsor}`]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </ItemRow>
          ))}
        </SortableList>
      ) : (
        <EmptyState title="No prizes yet" />
      )}
    </div>
  );
}
