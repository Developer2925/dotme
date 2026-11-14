import type {} from "@auth/core/jwt"; // makes the JWT augmentation below resolvable
import NextAuth from "next-auth";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";
import { identityFromProfile, isAllowed, type AdminIdentity } from "@/lib/admin/allow";
import { getProviderStore, isProvider, isProviderDisabled } from "@/lib/admin/providers";

declare module "next-auth" {
  interface Session {
    admin?: AdminIdentity;
  }
}
declare module "@auth/core/jwt" {
  interface JWT {
    admin?: AdminIdentity;
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [Google, GitHub], // AUTH_GOOGLE_ID/SECRET and AUTH_GITHUB_ID/SECRET come from env
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
  pages: { signIn: "/admin/login", error: "/admin/login" },
  callbacks: {
    // no session is ever issued to anyone outside the allowlist
    async signIn({ account, profile }) {
      if (!account || !profile || !isAllowed(identityFromProfile(account.provider, profile))) return false;
      if (!isProvider(account.provider)) return false;
      if (await isProviderDisabled(account.provider)) return false; // disconnected in settings
      // remember which providers the owner has used, for the settings page; never blocks a sign-in
      await (await getProviderStore())?.markConnected(account.provider).catch(() => {});
      return true;
    },
    jwt({ token, account, profile }) {
      if (account && profile) token.admin = identityFromProfile(account.provider, profile);
      return token;
    },
    session({ session, token }) {
      session.admin = token.admin;
      return session;
    },
  },
});
