import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { AuthForm } from "@/components/auth/auth-form";
import { AuthShell } from "@/components/auth/auth-shell";
import { getSession } from "@/lib/auth";
import { referredSlug } from "@/lib/referral";
import { safeRedirect } from "@/lib/safe-redirect";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in or create your Spaces account to register for programs.",
  robots: { index: false },
};

export default async function AuthPage({
  searchParams,
}: {
  searchParams: Promise<{
    redirect?: string | string[];
    mode?: string | string[];
    authError?: string | string[];
  }>;
}) {
  const { redirect: target, mode, authError } = await searchParams;
  // Signing in from anywhere after following a referral link goes back to that event, so the
  // referral isn't lost on the way.
  const referred = referredSlug((await cookies()).getAll().map((c) => c.name));
  const redirectTo = safeRedirect(
    typeof target === "string" ? target : referred ? `/hackathons/${referred}` : undefined,
  );

  if (await getSession()) redirect(redirectTo);

  return (
    <AuthShell>
      <AuthForm
        initialMode={mode === "sign-up" ? "sign-up" : "sign-in"}
        redirectTo={redirectTo}
        googleError={authError === "google"}
      />
    </AuthShell>
  );
}
