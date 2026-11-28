import { ConsoleHeader, Panel, Textarea } from "@/components/console/ui";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { serializeFaqs } from "@/lib/content-format";
import { ViewOnPage } from "@/components/console/view-on-page";
import { getContentPage } from "@/lib/api/console/content";
import { saveFaqsAction } from "@/server/console/actions/content";

export default async function FaqsPage({
  params,
}: {
  params: Promise<{ org: string; hackathon: string }>;
}) {
  const { org, hackathon: id } = await params;
  const { hackathon: h } = await getContentPage(org, id, "/content");

  return (
    <div className="space-y-6">
      <ConsoleHeader title="FAQs" actions={<ViewOnPage hackathon={h} section="faqs" />} />
      <ActionForm action={saveFaqsAction} hidden={{ hackathonId: h.id }} className="space-y-6">
        <Panel
          title="Questions"
          description='Start each question with "##", then write the answer below it.'
        >
          <Textarea
            name="faqs"
            rows={18}
            defaultValue={serializeFaqs(h.content.faqs)}
            placeholder={
              "## Can I participate solo?\nYes. You can register alone and join a team later."
            }
            className="font-mono text-xs leading-6"
            aria-label="FAQs"
          />
        </Panel>
        <SubmitButton variant="accent">Save FAQs</SubmitButton>
      </ActionForm>
    </div>
  );
}
