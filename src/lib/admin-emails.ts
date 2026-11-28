/**
 * The address invites, shared access and the admin list are matched against.
 * Null until the user has confirmed it, so nobody can sign up with someone else's email
 * and inherit what was granted to them.
 */
export function verifiedEmail(u: { email: string; emailVerified: boolean }) {
  return u.emailVerified ? u.email.toLowerCase() : null;
}

/** Super admins: bootstrapped from the environment, manage the admin list, can't be removed in-app. */
export function superAdminEmails(raw = process.env.PLATFORM_ADMIN_EMAILS) {
  return (raw ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isSuperAdmin(u: { email: string; emailVerified: boolean }) {
  const email = verifiedEmail(u);
  return !!email && superAdminEmails().includes(email);
}
