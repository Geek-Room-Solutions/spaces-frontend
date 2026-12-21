import { CopyCode } from "@/components/dashboard/copy-code";
import { RemoveButton } from "@/components/console/remove-button";
import {
  AddPanel,
  Checkbox,
  ConsoleHeader,
  EmptyState,
  Field,
  Input,
  Panel,
  Table,
  Th,
} from "@/components/console/ui";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import type { ReferralsData } from "@/lib/api/console/dashboard";
import { consoleGet, hackathonApiPath } from "@/lib/api/console/read";
import { consolePath } from "@/lib/routes";
import { requireHackathonAccess } from "@/server/access";
import {
  addReferralAction,
  removeReferralAction,
  renameReferralAction,
  setReferralsPublicAction,
} from "@/server/console/actions/collections";

export default async function ReferralsPage({
  params,
}: {
  params: Promise<{ org: string; hackathon: string }>;
}) {
  const { org, hackathon: id } = await params;
  const { hackathon: h } = await requireHackathonAccess(org, id);
  const {
    links,
    referrals,
    pageUrl,
    public: isPublic = false,
    publicUrl,
  } = await consoleGet<ReferralsData>(hackathonApiPath(h.id, "/referrals"), {
    query: { orgId: org },
    signIn: consolePath(org, id, "referrals"),
  });
  const stats = new Map(referrals.map((r) => [r.code, r]));
  const regsOf = (code: string) => stats.get(code)?.registrations ?? 0;
  const totals = links.reduce(
    (t, l) => ({ clicks: t.clicks + l.clicks, regs: t.regs + regsOf(l.code) }),
    { clicks: 0, regs: 0 },
  );
  const ranked = [...links].sort((a, b) => regsOf(b.code) - regsOf(a.code));
  const rate = (regs: number, clicks: number) =>
    clicks ? `${Math.round((regs / clicks) * 100)}%` : "—";

  return (
    <div className="space-y-6">
      <ConsoleHeader
        title="Referral Links"
        description="Give each partner, campus ambassador or channel its own link and see which ones bring builders in."
      />
      <AddPanel label="Create link" open={!links.length}>
        <ActionForm
          action={addReferralAction}
          hidden={{ hackathonId: h.id }}
          resetOnSuccess
          className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_200px_auto] sm:items-end"
        >
          <Field label="Label" htmlFor="label" required>
            <Input id="label" name="label" maxLength={80} placeholder="MSIT chapter" />
          </Field>
          <Field label="Code" htmlFor="code" hint="Optional">
            <Input id="code" name="code" maxLength={30} placeholder="msit" />
          </Field>
          <SubmitButton variant="accent">Create</SubmitButton>
        </ActionForm>
      </AddPanel>
      <Panel
        title="Public leaderboard"
        description="A page anyone can open showing each link's label, registrations and clicks. No registrant details. Labels are shown as written, so only publish it if they're fine to share."
      >
        <ActionForm
          action={setReferralsPublicAction}
          hidden={{ hackathonId: h.id }}
          className="flex flex-wrap items-center justify-between gap-4"
        >
          <Checkbox
            name="public"
            defaultChecked={isPublic}
            label="Show a public referral leaderboard"
            hint="Referrers can check their own numbers any time."
          />
          <SubmitButton variant="ghost" size="sm">
            Save
          </SubmitButton>
        </ActionForm>
        {isPublic && publicUrl ? (
          <div className="mt-4">
            <span className="text-subtle block truncate text-xs">{publicUrl}</span>
            <CopyCode code="Leaderboard link" value={publicUrl} />
          </div>
        ) : null}
      </Panel>
      {links.length ? (
        <Table>
          <thead>
            <tr>
              <Th>Label</Th>
              <Th>Link</Th>
              <Th>Clicks</Th>
              <Th>Registrations</Th>
              <Th>Conversion</Th>
              <Th className="w-10" />
            </tr>
          </thead>
          <tbody>
            {ranked.map((l) => (
              <tr key={l.id} className="align-top">
                <td>
                  <details>
                    <summary className="text-paper cursor-pointer list-none font-medium [&::-webkit-details-marker]:hidden">
                      {l.label}
                      <span className="text-subtle block text-[11px]">Rename</span>
                    </summary>
                    <ActionForm
                      action={renameReferralAction}
                      hidden={{ hackathonId: h.id, referralId: l.id }}
                      className="mt-2 flex gap-2"
                    >
                      <Input
                        name="label"
                        defaultValue={l.label}
                        aria-label="Label"
                        maxLength={80}
                      />
                      <SubmitButton variant="ghost" size="sm">
                        Save
                      </SubmitButton>
                    </ActionForm>
                  </details>
                </td>
                <td>
                  <span className="text-subtle block truncate text-xs">{`${pageUrl}?ref=${l.code}`}</span>
                  <CopyCode code={l.code} value={`${pageUrl}?ref=${l.code}`} />
                </td>
                <td className="text-muted font-mono">{l.clicks}</td>
                <td className="text-paper font-mono">{regsOf(l.code)}</td>
                <td className="text-muted font-mono">{rate(regsOf(l.code), l.clicks)}</td>
                <td>
                  <RemoveButton
                    action={removeReferralAction}
                    hidden={{ hackathonId: h.id, referralId: l.id }}
                  />
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-line border-t">
              <td className="text-subtle text-xs font-medium">Total</td>
              <td />
              <td className="text-paper font-mono">{totals.clicks}</td>
              <td className="text-paper font-mono">{totals.regs}</td>
              <td className="text-muted font-mono">{rate(totals.regs, totals.clicks)}</td>
              <td />
            </tr>
          </tfoot>
        </Table>
      ) : (
        <EmptyState title="No referral links yet">
          Create one per campus chapter, partner or social post to see which channel brings builders
          in.
        </EmptyState>
      )}
    </div>
  );
}
