import { ConsoleHeader, Field, Panel, Textarea } from "@/components/console/ui";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { serializeLines, serializeParagraphs } from "@/lib/content-format";
import { ViewOnPage } from "@/components/console/view-on-page";
import { getContentPage } from "@/lib/api/console/content";
import { savePageContentAction } from "@/server/console/actions/content";

export default async function PageContentPage({
  params,
}: {
  params: Promise<{ org: string; hackathon: string }>;
}) {
  const { org, hackathon: id } = await params;
  const { hackathon: h } = await getContentPage(org, id, "/content");
  const c = h.content;

  return (
    <div className="space-y-6">
      <ConsoleHeader
        title="Page content"
        description="Write in plain text. Wrap words in **double asterisks** to make them bold."
        actions={<ViewOnPage hackathon={h} section="overview" />}
      />
      <ActionForm
        action={savePageContentAction}
        hidden={{ hackathonId: h.id }}
        className="space-y-6"
      >
        <Panel title="Overview" description="Separate paragraphs with an empty line.">
          <Textarea
            name="overview"
            rows={10}
            defaultValue={serializeParagraphs(c.overview)}
            aria-label="Overview"
          />
        </Panel>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Panel title="Highlights" description="One per line. Shown as the numbered list.">
            <Textarea
              name="highlights"
              rows={6}
              defaultValue={serializeLines(c.highlights)}
              aria-label="Highlights"
            />
          </Panel>
          <Panel title="Why participate?" description="One reason per line.">
            <Textarea
              name="whyParticipate"
              rows={6}
              defaultValue={serializeLines(c.whyParticipate)}
              aria-label="Why participate"
            />
          </Panel>
        </div>
        <Field label="Closing lines" hint="Short lines shown after the overview, one per line.">
          <Textarea
            name="outro"
            rows={3}
            defaultValue={serializeLines(c.outro)}
            aria-label="Closing lines"
          />
        </Field>
        <SubmitButton variant="accent">Save content</SubmitButton>
      </ActionForm>
    </div>
  );
}
