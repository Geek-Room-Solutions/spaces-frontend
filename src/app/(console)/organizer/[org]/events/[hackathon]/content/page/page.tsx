import { AboutEditor } from "@/components/console/about-editor";
import { ConsoleHeader, Panel } from "@/components/console/ui";
import { ViewOnPage } from "@/components/console/view-on-page";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { getContentPage } from "@/lib/api/console/content";
import { serializeParagraphs } from "@/lib/content-format";
import { savePageContentAction } from "@/server/console/actions/content";

export default async function PageContentPage({
  params,
}: {
  params: Promise<{ org: string; hackathon: string }>;
}) {
  const { org, hackathon: id } = await params;
  const { hackathon: h } = await getContentPage(org, id, "/content");

  return (
    <div className="space-y-6">
      <ConsoleHeader
        title="Page content"
        description="The About section of your event page."
        actions={<ViewOnPage hackathon={h} section="overview" />}
      />
      <ActionForm
        action={savePageContentAction}
        hidden={{ hackathonId: h.id }}
        className="space-y-6"
      >
        <Panel
          title="About"
          description="Line breaks are kept; an empty line starts a new paragraph. **Bold**, [link text](https://…) for links, and images on their own line."
        >
          <AboutEditor hackathonId={h.id} defaultValue={serializeParagraphs(h.content.overview)} />
        </Panel>
        <SubmitButton variant="accent">Save content</SubmitButton>
      </ActionForm>
    </div>
  );
}
