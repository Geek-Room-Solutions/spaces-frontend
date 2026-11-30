import { ConsoleHeader, Panel, Textarea } from "@/components/console/ui";
import { ViewOnPage } from "@/components/console/view-on-page";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { getContentPage } from "@/lib/api/console/content";
import { serializeLines } from "@/lib/content-format";
import { saveRulesAction } from "@/server/console/actions/content";

export default async function EligibilityPage({
  params,
}: {
  params: Promise<{ org: string; hackathon: string }>;
}) {
  const { org, hackathon: id } = await params;
  const { hackathon: h } = await getContentPage(org, id, "/content");

  return (
    <div className="space-y-6">
      <ConsoleHeader
        title="Eligibility criteria"
        description="Who can take part. Shown in the Eligibility section of the event page."
        actions={<ViewOnPage hackathon={h} section="eligibility" />}
      />
      {/* Saves only the eligibility list; the rules are edited on their own page. */}
      <ActionForm action={saveRulesAction} hidden={{ hackathonId: h.id }} className="space-y-6">
        <Panel title="Who can take part" description="One point per line.">
          <Textarea
            name="eligibility"
            rows={8}
            defaultValue={serializeLines(h.content.eligibility)}
            placeholder={
              "Open to students and working professionals\nParticipants must be 18 or older"
            }
            aria-label="Eligibility criteria"
          />
        </Panel>
        <SubmitButton variant="accent">Save eligibility</SubmitButton>
      </ActionForm>
    </div>
  );
}
