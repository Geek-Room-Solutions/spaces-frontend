import Image from "next/image";
import { BannerImage } from "@/components/ui/banner-image";

import { ConsoleHeader, fileInputClass, Panel } from "@/components/console/ui";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { getContentPage } from "@/lib/api/console/content";
import { uploadBrandingAction } from "@/server/console/actions/content";

export default async function BrandingPage({
  params,
}: {
  params: Promise<{ org: string; hackathon: string }>;
}) {
  const { org, hackathon: id } = await params;
  const { hackathon: h } = await getContentPage(org, id, "/content");

  return (
    <div className="space-y-6">
      <ConsoleHeader title="Branding" description="PNG, JPG or WebP, up to 4 MB." />
      <Panel
        title="Cover image"
        description="Shown as the main header and on program cards. 16:9, at least 1600×900."
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-center">
          <div className="border-line relative aspect-video overflow-hidden rounded-xl border">
            <BannerImage src={h.banner} alt="Current cover" sizes="600px" />
          </div>
          <ActionForm
            action={uploadBrandingAction}
            hidden={{ hackathonId: h.id, field: "banner" }}
            resetOnSuccess
            className="space-y-4"
          >
            <input
              type="file"
              name="file"
              accept="image/png,image/jpeg,image/webp"
              aria-label="Cover image"
              className={fileInputClass}
            />
            <SubmitButton variant="accent">Upload cover</SubmitButton>
          </ActionForm>
        </div>
      </Panel>
      <Panel title="Logo" description="Square, at least 200×200. Shown next to the title.">
        <div className="flex flex-wrap items-center gap-6">
          <div className="border-line bg-ink-3 relative grid size-24 place-items-center overflow-hidden rounded-xl border">
            {h.logo ? (
              <Image src={h.logo} alt="Current logo" fill sizes="96px" className="object-cover" />
            ) : (
              <span className="text-subtle text-xs">No logo</span>
            )}
          </div>
          <ActionForm
            action={uploadBrandingAction}
            hidden={{ hackathonId: h.id, field: "logo" }}
            resetOnSuccess
            className="flex-1 space-y-4"
          >
            <input
              type="file"
              name="file"
              accept="image/png,image/jpeg,image/webp"
              aria-label="Logo"
              className={fileInputClass}
            />
            <SubmitButton variant="ghost">Upload logo</SubmitButton>
          </ActionForm>
        </div>
      </Panel>
    </div>
  );
}
