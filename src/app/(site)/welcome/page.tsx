import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { Checkbox, Field, Input, Select } from "@/components/console/ui";
import { ActionForm, FormStatus, SubmitButton } from "@/components/forms/action-form";
import { Container } from "@/components/ui/container";
import { getSession } from "@/lib/auth";
import { COUNTRIES } from "@/lib/countries";
import { safeRedirect } from "@/lib/safe-redirect";

import { completeOnboardingAction } from "./actions";

export const metadata: Metadata = { title: "Welcome", robots: { index: false, follow: false } };

const choice =
  "border-line hover:border-line-strong has-[:checked]:border-orange/40 has-[:checked]:bg-orange-soft flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm transition-colors";

/**
 * One-time onboarding for every account, new or existing: phone, city and country, the Terms and
 * Privacy Policy, and a yes/no answer to the newsletter (nothing preselected; "no" is fine).
 * Signed-in pages send people here until it's done (requireSession).
 */
export default async function WelcomePage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const next = safeRedirect((await searchParams).next ?? "/dashboard");
  const session = await getSession();
  if (!session) redirect(`/auth?redirect=${encodeURIComponent(`/welcome?next=${next}`)}`);
  if (session.user.onboardedAt) redirect(next);
  const u = session.user;

  return (
    <section className="pt-28 pb-24 sm:pt-36">
      <Container className="max-w-xl">
        <div className="surface rounded-[32px] p-7 sm:p-9">
          <h1 className="text-paper text-3xl font-semibold tracking-tight">Welcome to Spaces</h1>
          <p className="text-muted mt-2">
            A few details before you start. You only do this once, and you can change them later in
            your profile.
          </p>

          <ActionForm action={completeOnboardingAction} className="mt-8 space-y-5">
            <input type="hidden" name="next" value={next} />
            <Field label="Full name" htmlFor="name" required>
              <Input id="name" name="name" required defaultValue={u.name} autoComplete="name" />
            </Field>
            <Field label="Phone" htmlFor="phone" required hint="For event updates from organizers">
              <Input
                id="phone"
                name="phone"
                type="tel"
                required
                autoComplete="tel"
                placeholder="+91 98765 43210"
                defaultValue={u.phone ?? ""}
              />
            </Field>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Field label="City" htmlFor="city" required>
                <Input
                  id="city"
                  name="city"
                  required
                  placeholder="New Delhi"
                  autoComplete="address-level2"
                  defaultValue={u.city ?? ""}
                />
              </Field>
              <Field label="Country" htmlFor="country" required>
                <Select
                  id="country"
                  name="country"
                  searchable
                  required
                  defaultValue={u.country ?? ""}
                >
                  <option value="">Select country</option>
                  {COUNTRIES.map(([code, name]) => (
                    <option key={code} value={code}>
                      {name}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            <fieldset>
              <legend className="text-paper text-[13px] font-medium tracking-tight">
                Send me Geek Room&apos;s newsletter: new hackathons, programs and opportunities
                <span className="text-orange"> *</span>
              </legend>
              <p className="text-subtle mt-0.5 text-[13px]">
                Your choice. Event updates for programs you join come either way. Unsubscribe any
                time.
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <label className={choice}>
                  <input
                    type="radio"
                    name="newsletter"
                    value="yes"
                    required
                    className="accent-orange size-4"
                  />
                  Yes, send it
                </label>
                <label className={choice}>
                  <input
                    type="radio"
                    name="newsletter"
                    value="no"
                    required
                    className="accent-orange size-4"
                  />
                  No thanks
                </label>
              </div>
            </fieldset>

            <Checkbox
              name="terms"
              required
              label="I agree to the Terms and Privacy Policy"
              hint="Required to use Spaces."
            />
            <p className="text-subtle -mt-3 text-xs">
              Read the{" "}
              <Link href="/legal/terms-and-conditions" className="underline" target="_blank">
                Terms
              </Link>{" "}
              and{" "}
              <Link href="/legal/privacy-policy" className="underline" target="_blank">
                Privacy Policy
              </Link>
              .
            </p>

            <FormStatus />
            <SubmitButton className="w-full">Continue</SubmitButton>
          </ActionForm>
        </div>
      </Container>
    </section>
  );
}
