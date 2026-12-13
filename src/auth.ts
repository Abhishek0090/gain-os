import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { loginSchema } from "@/lib/validations/auth";
import { verifyCredentials } from "@/lib/services/users";

class InvalidLogin extends CredentialsSignin {
  code = "invalid_credentials";
}

export const { handlers, auth, signIn, signOut, unstable_update } = NextAuth({
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 14 },
  pages: { signIn: "/login" },
  trustHost: true,
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(raw) {
        const parsed = loginSchema.safeParse(raw);
        if (!parsed.success) throw new InvalidLogin();
        const user = await verifyCredentials(parsed.data.email, parsed.data.password);
        if (!user) throw new InvalidLogin();
        return { id: user.id, email: user.email, name: user.name, onboarded: Boolean(user.onboardedAt) };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user, trigger, session }) {
      if (user) {
        token.sub = user.id;
        token.onboarded = user.onboarded ?? false;
      }
      // Only the onboarded flag and display name may be refreshed from the client-side session update.
      if (trigger === "update" && session && typeof session === "object") {
        const u = (session as { user?: { onboarded?: unknown; name?: unknown } }).user;
        if (u?.onboarded === true) token.onboarded = true;
        if (typeof u?.name === "string" && u.name.length <= 80) token.name = u.name;
      }
      return token;
    },
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      session.user.onboarded = Boolean(token.onboarded);
      return session;
    },
  },
});
