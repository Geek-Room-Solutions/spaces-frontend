import { ArrowUpRight, Mail } from "lucide-react";
import Link from "next/link";

import { Checkbox, ConsoleHeader, Field, Input, Panel, StatCard } from "@/components/console/ui";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { Badge } from "@/components/ui/badge";
import { formatStamp } from "@/lib/dates";
import { formatNumber } from "@/lib/utils";
import type { CertificatesPage as CertificatesData } from "@/lib/api/console/judging";
import { consoleGet, eventPagePath } from "@/lib/api/console/read";
import { consolePath } from "@/lib/routes";
import {
  emailCertificatesAction,
  saveCertificateSettingsAction,
} from "@/server/console/actions/certificates";

export default async function CertificatesPage({
  params,
}: {
  params: Promise<{ org: string; hackathon: string }>;
}) {
  const { org, hackathon: id } = await params;
  const {
    hackathon: h,
    recipients,
    winners,
    sample,
  } = await consoleGet<CertificatesData>(eventPagePath(org, id, "/certificates"), {
    signIn: consolePath(org, id, "certificates"),
  });
  const s = h.certificates;
  const ended = h.endDate < new Date();
  const state = !s.enabled
    ? { tone: "neutral", label: "Off", text: "Participants don't see a certificate." }
    : ended
      ? { tone: "success", label: "Issued", text: "Every eligible builder can open theirs." }
      : {
          tone: "teal",
          label: "Scheduled",
          text: `Unlock automatically when the event ends, ${formatStamp(h.endDate.toISOString())}.`,
        };
  const hid = { hackathonId: h.id };

  return (
    <div className="space-y-6">
      <ConsoleHeader
        title="Certificates"
        description="Verifiable certificates for everyone who took part, and achievement certificates for winners once results are published. Builders download them as PDF from their dashboard."
        actions={
          sample ? (
            <Link
              href={`/certificates/${sample.id}`}
              target="_blank"
              className="border-line-strong text-paper hover:bg-ink-3 inline-flex min-h-9 items-center gap-1.5 rounded-xl border px-3.5 text-[13px] font-medium transition-colors"
            >
              Preview a certificate <ArrowUpRight className="size-3" />
            </Link>
          ) : null
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="border-line bg-ink-2 rounded-xl border p-5">
          <p className="text-subtle text-xs font-medium">Status</p>
          <Badge tone={state.tone as "neutral" | "success" | "teal"} className="mt-2">
            {state.label}
          </Badge>
          <p className="text-muted mt-2 text-xs">{state.text}</p>
        </div>
        <StatCard
          label="Participation"
          value={formatNumber(recipients.length)}
          hint={s.requireSubmission ? "Builders whose team submitted" : "Everyone not rejected"}
        />
        <StatCard
          label="Achievement"
          value={formatNumber(winners.length)}
          hint={h.resultsPublishedAt ? "Winning builders" : "After you publish results"}
        />
      </div>

      <Panel title="Settings">
        <ActionForm action={saveCertificateSettingsAction} hidden={hid} className="space-y-5">
          <Checkbox
            name="enabled"
            label="Issue certificates"
            hint="They unlock for builders when the event ends."
            defaultChecked={s.enabled}
          />
          <Checkbox
            name="requireSubmission"
            label="Only for builders whose team submitted a project"
            defaultChecked={s.requireSubmission}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field
              label="Signed by"
              htmlFor="signatory"
              hint="Name printed above the signature line"
            >
              <Input
                id="signatory"
                name="signatory"
                maxLength={80}
                defaultValue={s.signatory ?? ""}
                placeholder="Aarav Mehta"
              />
            </Field>
            <Field label="Their title" htmlFor="signatoryTitle">
              <Input
                id="signatoryTitle"
                name="signatoryTitle"
                maxLength={80}
                defaultValue={s.signatoryTitle ?? ""}
                placeholder="Lead organiser"
              />
            </Field>
          </div>
          <SubmitButton variant="accent">Save settings</SubmitButton>
        </ActionForm>
      </Panel>

      <Panel
        title="Let everyone know"
        description="Emails each eligible builder a link to their certificate."
      >
        <ActionForm
          action={emailCertificatesAction}
          hidden={hid}
          confirm={`Email ${recipients.length} builders their certificate?`}
          inlineStatus
        >
          <SubmitButton variant="ghost" size="sm" disabled={!s.enabled || !ended}>
            <Mail className="size-3.5" /> Email certificates
          </SubmitButton>
        </ActionForm>
        {!ended ? (
          <p className="text-subtle mt-2 text-xs">Available once the event has ended.</p>
        ) : null}
      </Panel>
    </div>
  );
}
