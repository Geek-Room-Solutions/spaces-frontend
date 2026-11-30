import { Trash2 } from "lucide-react";

import { ActionForm, SubmitButton, type FormState } from "@/components/forms/action-form";

/** Trash-can button bound to a console delete action. */
export function RemoveButton({
  action,
  hidden,
  confirm,
  label = "Remove",
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  hidden: Record<string, string>;
  confirm?: string;
  label?: string;
}) {
  return (
    <ActionForm action={action} hidden={hidden} confirm={confirm}>
      <SubmitButton
        variant="link"
        aria-label={label}
        title={label}
        className="border-line text-subtle grid size-9 place-items-center rounded-xl border transition-colors hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300"
      >
        <Trash2 className="size-4" />
      </SubmitButton>
    </ActionForm>
  );
}
