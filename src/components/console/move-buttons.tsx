import { ArrowDown, ArrowUp } from "lucide-react";

import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { moveItemAction } from "@/server/console/actions/order";

type Kind =
  | "track"
  | "resource"
  | "registrationQuestion"
  | "prize"
  | "sponsor"
  | "submissionQuestion";

/** Up/down arrows that reorder an item within its list. */
export function MoveButtons({
  hackathonId,
  kind,
  itemId,
  index,
  count,
}: {
  hackathonId: string;
  kind: Kind;
  itemId: string;
  index: number;
  count: number;
}) {
  if (count < 2) return null;
  const hidden = { hackathonId, kind, itemId };
  return (
    <span className="flex">
      {(["up", "down"] as const).map((dir) => {
        const disabled = dir === "up" ? index === 0 : index === count - 1;
        return (
          <ActionForm key={dir} action={moveItemAction} hidden={{ ...hidden, dir }}>
            <SubmitButton
              variant="link"
              disabled={disabled}
              aria-label={dir === "up" ? "Move up" : "Move down"}
              className="text-subtle hover:text-paper grid size-8 place-items-center disabled:opacity-25"
            >
              {dir === "up" ? <ArrowUp className="size-3.5" /> : <ArrowDown className="size-3.5" />}
            </SubmitButton>
          </ActionForm>
        );
      })}
    </span>
  );
}
