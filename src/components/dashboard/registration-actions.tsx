"use client";

import { Loader2, LogOut } from "lucide-react";
import { useActionState, useState } from "react";

import { withdrawAction, type DashboardActionState } from "@/app/(site)/dashboard/actions";
import { Button } from "@/components/ui/button";

function ErrorText({ state }: { state: DashboardActionState }) {
  return state.error ? <p className="mt-2 text-xs text-red-400">{state.error}</p> : null;
}

export function WithdrawButton({
  programSlug,
  programTitle,
}: {
  programSlug: string;
  programTitle: string;
}) {
  const [state, action, pending] = useActionState(withdrawAction, {});
  const [confirming, setConfirming] = useState(false);
  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="text-subtle text-xs underline-offset-4 hover:text-red-300 hover:underline"
      >
        Withdraw registration
      </button>
    );
  }
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="programSlug" value={programSlug} />
      <span className="text-muted text-xs">Withdraw from {programTitle}?</span>
      <Button type="submit" variant="subtle" size="sm" disabled={pending} className="text-red-300">
        {pending ? <Loader2 className="size-3.5 animate-spin" /> : <LogOut className="size-3.5" />}{" "}
        Yes, withdraw
      </Button>
      <Button type="button" variant="link" onClick={() => setConfirming(false)} className="text-xs">
        Cancel
      </Button>
      <ErrorText state={state} />
    </form>
  );
}
