export type AdminIdentity = { provider: string; id: string; email?: string | null; emailVerified?: boolean };
export type AllowEnv = { googleEmail?: string; githubId?: string };

export const allowEnv = (): AllowEnv => ({ googleEmail: process.env.ADMIN_GOOGLE_EMAIL, githubId: process.env.ADMIN_GITHUB_ID });

/** The only access rule. Google: verified email match. GitHub: numeric id match (usernames can be re-registered). */
export function isAllowed(who: AdminIdentity | null | undefined, env: AllowEnv = allowEnv()): boolean {
  if (!who) return false;
  const email = env.googleEmail?.trim().toLowerCase();
  const gh = env.githubId?.trim();
  if (who.provider === "google") return !!email && who.emailVerified === true && who.email?.toLowerCase() === email;
  if (who.provider === "github") return !!gh && /^\d+$/.test(gh) && who.id === gh;
  return false;
}

export function identityFromProfile(provider: string, profile: Record<string, unknown>): AdminIdentity {
  if (provider === "google")
    return {
      provider,
      id: String(profile.sub),
      email: typeof profile.email === "string" ? profile.email : null,
      emailVerified: profile.email_verified === true,
    };
  // GitHub email is not used for access, so it is not kept
  return { provider, id: String(profile.id), email: null, emailVerified: false };
}

export const adminConfigured = () => !!process.env.AUTH_SECRET && !!(process.env.ADMIN_GOOGLE_EMAIL || process.env.ADMIN_GITHUB_ID);
