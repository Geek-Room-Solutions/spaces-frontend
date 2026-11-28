import { ConsoleHeader, Panel, Textarea } from "@/components/console/ui";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { serializeLines, serializeRules } from "@/lib/content-format";
import { ViewOnPage } from "@/components/console/view-on-page";
import { getContentPage } from "@/lib/api/console/content";
import { saveRulesAction } from "@/server/console/actions/content";

const EXAMPLE = `## Team size
Teams can have **1–4** members.

## Submission requirements
Each submission must include:
- A working demo
- Source code`;

export default async function RulesPage({
  params,
}: {
  params: Promise<{ org: string; hackathon: string }>;
}) {
  const { org, hackathon: id } = await params;
  const { hackathon: h } = await getContentPage(org, id, "/content");

  return (
    <div className="space-y-6">
      <ConsoleHeader
        title="Rules & Eligibility"
        actions={<ViewOnPage hackathon={h} section="rules" />}
      />
      <ActionForm action={saveRulesAction} hidden={{ hackathonId: h.id }} className="space-y-6">
        <Panel
          title="Rules"
          description='Start each rule with "## Title" (text without one is saved as "General rules"). Lines starting with "-" become a list.'
        >
          <Textarea
            name="rules"
            rows={18}
            defaultValue={serializeRules(h.content.rules)}
            placeholder={EXAMPLE}
            className="font-mono text-xs leading-6"
            aria-label="Rules"
          />
        </Panel>
        <Panel title="Eligibility" description="Who can take part, one point per line.">
          <Textarea
            name="eligibility"
            rows={6}
            defaultValue={serializeLines(h.content.eligibility)}
            aria-label="Eligibility"
          />
        </Panel>
        <SubmitButton variant="accent">Save rules</SubmitButton>
      </ActionForm>
    </div>
  );
}
