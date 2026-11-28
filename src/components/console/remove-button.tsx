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
      <SubmitButton variant="link" aria-label={label} className="text-subtle hover:text-red-300">
        <Trash2 className="size-4" />
      </SubmitButton>
    </ActionForm>
  );
}
