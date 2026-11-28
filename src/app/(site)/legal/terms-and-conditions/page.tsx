import type { Metadata } from "next";

import { LegalPage } from "@/components/legal/legal-page";
import { termsAndConditions } from "@/content/legal";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Terms & Conditions",
  description: "The terms that govern your use of Geek Space and Geek Room programs.",
  path: "/legal/terms-and-conditions",
  eyebrow: "Legal",
});

export default function TermsPage() {
  return <LegalPage doc={termsAndConditions} />;
}
