import { FormattedTextarea } from "@/components/console/format-toolbar";

/** The About textarea with the formatting toolbar. Everything stays plain text. */
export function AboutEditor({
  hackathonId,
  defaultValue,
}: {
  hackathonId: string;
  defaultValue: string;
}) {
  return (
    <FormattedTextarea
      hackathonId={hackathonId}
      name="overview"
      rows={16}
      defaultValue={defaultValue}
      aria-label="About"
    />
  );
}
