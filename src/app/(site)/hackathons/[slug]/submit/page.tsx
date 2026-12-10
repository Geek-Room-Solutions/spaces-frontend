import { redirect } from "next/navigation";

/**
 * The old event-level submission form. Forms now live in the event's rounds, answered from the
 * participant dashboard, so links people already have (emails, posts) lead there. The
 * dashboard asks unsigned visitors to sign in and sends unregistered ones to the event page.
 */
export default async function SubmitRedirect({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  redirect(`/dashboard/${encodeURIComponent(slug)}?tab=submissions`);
}
