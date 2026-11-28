"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { authErrorBox } from "@/components/auth/styles";
import { fieldClass } from "@/components/forms/field-class";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

// Same field look as the rest of the profile page.
const label = "text-paper block text-sm font-medium";
const input = cn(fieldClass, "mt-2 block py-2.5");

export function ChangePasswordForm() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const busy = useRef(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    setError(null);
    setSaved(false);
    if (newPassword.length < 12 || newPassword.length > 128 || newPassword !== confirmPassword) {
      setError("Use matching passwords between 12 and 128 characters.");
      return;
    }
    busy.current = true;
    setPending(true);
    try {
      const result = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: true,
      });
      if (result.error) throw new Error("Password change failed");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setSaved(true);
    } catch {
      setError("Could not change your password. Check your current password and try again.");
    } finally {
      busy.current = false;
      setPending(false);
    }
  }
  return (
    <div>
      <form onSubmit={submit} aria-busy={pending}>
        <fieldset disabled={pending} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2 sm:max-w-[calc(50%-0.5rem)]">
            <label className={label} htmlFor="current-password">
              Current password
            </label>
            <input
              id="current-password"
              name="currentPassword"
              type="password"
              autoComplete="current-password"
              required
              maxLength={128}
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              className={input}
            />
          </div>
          <div>
            <label className={label} htmlFor="new-password">
              New password
            </label>
            <input
              id="new-password"
              name="newPassword"
              type="password"
              autoComplete="new-password"
              required
              minLength={12}
              maxLength={128}
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              className={input}
            />
          </div>
          <div>
            <label className={label} htmlFor="confirm-password">
              Confirm new password
            </label>
            <input
              id="confirm-password"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              required
              minLength={12}
              maxLength={128}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              className={input}
            />
          </div>
          <p className="text-subtle text-xs sm:col-span-2">
            At least 12 characters. Changing it signs you out everywhere else.
          </p>
          <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2">
            <p className="text-muted text-sm">
              Signed in with Google or an email code?{" "}
              <Link
                href="/auth/forgot-password?redirect=%2Fprofile"
                className="text-orange hover:text-orange-deep font-medium"
              >
                Set a password instead
              </Link>
            </p>
            <Button type="submit" variant="subtle" disabled={pending}>
              {pending ? "Saving…" : "Update password"}
            </Button>
          </div>
        </fieldset>
        {error ? (
          <p role="alert" className={`${authErrorBox} mt-4`}>
            {error}
          </p>
        ) : null}
        {saved ? (
          <p
            role="status"
            className="border-success/20 bg-success-soft text-success mt-4 rounded-xl border px-4 py-3 text-sm"
          >
            Password changed. Other sessions have been signed out.
          </p>
        ) : null}
      </form>
    </div>
  );
}
