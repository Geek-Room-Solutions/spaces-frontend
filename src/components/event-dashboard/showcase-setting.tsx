import { setShowcaseVisibilityAction } from "@/app/(site)/dashboard/actions";
import { Checkbox } from "@/components/console/ui";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { getMyShowcaseVisibility } from "@/lib/api/showcase";

/** The team's switch for the event's public project showcase; nothing until there's a project. */
export async function ShowcaseSetting({ slug }: { slug: string }) {
  const state = await getMyShowcaseVisibility(slug).catch(() => null);
  if (!state) return null;
  return (
    <div className="surface rounded-[24px] p-5">
      <ActionForm
        action={setShowcaseVisibilityAction}
        hidden={{ slug }}
        className="flex flex-wrap items-center justify-between gap-4"
      >
        <Checkbox
          name="show"
          defaultChecked={!state.hidden}
          label="Show our project in the public showcase"
          hint="After results, every submitted project gets a public page with its links. Anyone on your team can change this."
        />
        <SubmitButton variant="ghost" size="sm">
          Save
        </SubmitButton>
      </ActionForm>
    </div>
  );
}
