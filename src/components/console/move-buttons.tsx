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
    <span className="border-line flex overflow-hidden rounded-xl border">
      {(["up", "down"] as const).map((dir) => {
        const disabled = dir === "up" ? index === 0 : index === count - 1;
        return (
          <ActionForm key={dir} action={moveItemAction} hidden={{ ...hidden, dir }}>
            <SubmitButton
              variant="link"
              disabled={disabled}
              aria-label={dir === "up" ? "Move up" : "Move down"}
              title={dir === "up" ? "Move up" : "Move down"}
              className="text-subtle hover:bg-ink-3 hover:text-paper grid h-9 w-8 place-items-center rounded-none disabled:opacity-25"
            >
              {dir === "up" ? <ArrowUp className="size-4" /> : <ArrowDown className="size-4" />}
            </SubmitButton>
          </ActionForm>
        );
      })}
    </span>
  );
}
