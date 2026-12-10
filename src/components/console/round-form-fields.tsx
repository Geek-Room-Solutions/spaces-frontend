import { Checkbox, Field, Input, Textarea } from "@/components/console/ui";
import { toLocalInput } from "@/lib/utils";

/** A round form's settings, shared by "Add a form" and the form's settings panel. */
export function RoundFormFields({
  idPrefix,
  form,
  round,
}: {
  idPrefix: string;
  form?: {
    title: string;
    description: string;
    required: boolean;
    opensAt: Date | null;
    closesAt: Date | null;
  };
  /** The round's dates, the default window. */
  round: { startsAt: Date; endsAt: Date };
}) {
  const id = (name: string) => `${idPrefix}-${name}`;
  return (
    <div className="space-y-4">
      <Field label="Form name" htmlFor={id("title")} required>
        <Input
          id={id("title")}
          name="title"
          defaultValue={form?.title}
          maxLength={120}
          placeholder="e.g. Project submission"
        />
      </Field>
      <Field
        label="Description"
        htmlFor={id("description")}
        hint="Shown to teams above the questions."
      >
        <Textarea
          id={id("description")}
          name="description"
          rows={2}
          maxLength={1000}
          defaultValue={form?.description}
        />
      </Field>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          label="Opens (IST)"
          htmlFor={id("opensAt")}
          hint={`Empty: when the round starts (${toLocalInput(round.startsAt).replace("T", " ")})`}
        >
          <Input
            id={id("opensAt")}
            name="opensAt"
            type="datetime-local"
            defaultValue={toLocalInput(form?.opensAt)}
          />
        </Field>
        <Field
          label="Closes (IST)"
          htmlFor={id("closesAt")}
          hint={`Empty: when the round ends (${toLocalInput(round.endsAt).replace("T", " ")})`}
        >
          <Input
            id={id("closesAt")}
            name="closesAt"
            type="datetime-local"
            defaultValue={toLocalInput(form?.closesAt)}
          />
        </Field>
      </div>
      <Checkbox
        name="required"
        label="Required for eligibility"
        hint="A team is eligible in the round once it has answered every required form."
        defaultChecked={form?.required ?? true}
      />
    </div>
  );
}
