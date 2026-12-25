/** Cookie that remembers which referral link brought a builder to a program. */
export const referralCookie = (slug: string) => `gr_ref_${slug}`;

/** The event a referral link brought this browser to (the first one, if several), or undefined. */
export function referredSlug(names: string[]) {
  const slug = names.find((n) => n.startsWith("gr_ref_"))?.slice("gr_ref_".length);
  return slug && /^[A-Za-z0-9][A-Za-z0-9_-]{0,199}$/.test(slug) ? slug : undefined;
}
