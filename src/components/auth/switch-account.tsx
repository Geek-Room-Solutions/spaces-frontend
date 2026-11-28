"use client";

import { authClient } from "@/lib/auth-client";
import { useState } from "react";

import { safeRedirect } from "@/lib/safe-redirect";

export function SwitchAccount({ redirectTo }: { redirectTo: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <span>
      <button
        type="button"
        disabled={pending}
        className="text-orange hover:text-paper underline underline-offset-4 disabled:opacity-60"
        onClick={async () => {
          setPending(true);
          setError(null);
          try {
            const result = await authClient.signOut();
            if (result.error) throw new Error("Sign-out failed");
            window.location.assign(
              `/auth?redirect=${encodeURIComponent(safeRedirect(redirectTo))}`,
            );
          } catch {
            setError("Could not switch accounts. Please try again.");
            setPending(false);
          }
        }}
      >
        {pending ? "Signing out…" : "Switch account"}
      </button>
      {error ? (
        <span role="alert" className="ml-2 text-red-300">
          {error}
        </span>
      ) : null}
    </span>
  );
}
