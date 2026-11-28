"use client";

import { authClient } from "@/lib/auth-client";
import { Loader2, LogOut } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";

export function SignOutButton() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div>
      <Button
        variant="ghost"
        size="sm"
        disabled={pending}
        onClick={async () => {
          setPending(true);
          setError(null);
          try {
            const result = await authClient.signOut();
            if (result.error) throw new Error("Sign-out failed");
            window.location.assign("/");
          } catch {
            setError("Could not sign out. Please try again.");
            setPending(false);
          }
        }}
      >
        {pending ? <Loader2 className="size-3.5 animate-spin" /> : <LogOut className="size-3.5" />}{" "}
        Sign out
      </Button>
      {error ? (
        <p role="alert" className="mt-2 text-sm text-red-300">
          {error}
        </p>
      ) : null}
    </div>
  );
}
