import NextAuth from "next-auth";
import type { DefaultSession } from "next-auth";
import Resend from "next-auth/providers/resend";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { getDatabase } from "./db/client";
import { accounts, sessions, users, verificationTokens } from "./db/schema";
import { reserveLoginEmail } from "./services/auth-email-limit";

declare module "next-auth" {
  interface Session {
    user: DefaultSession["user"] & { id: string };
  }
}

export function authAvailable(): boolean {
  const url = process.env.AUTH_URL;
  if (!url || !process.env.DATABASE_URL || !process.env.AUTH_SECRET ||
      !process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) return false;
  try {
    const origin = new URL(url);
    return origin.protocol === "https:" ||
      (origin.protocol === "http:" && ["localhost", "127.0.0.1"].includes(origin.hostname));
  } catch {
    return false;
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth(() => {
  const secret = process.env.AUTH_SECRET;
  if (!secret || !authAvailable()) return { providers: [] };
  const database = getDatabase();
  const resend = Resend({
    apiKey: process.env.RESEND_API_KEY,
    from: process.env.EMAIL_FROM,
    maxAge: 15 * 60,
  });

  return {
    adapter: DrizzleAdapter(database, {
      accountsTable: accounts,
      sessionsTable: sessions,
      usersTable: users,
      verificationTokensTable: verificationTokens,
    }),
    session: { strategy: "database", maxAge: 7 * 86400 },
    providers: [{
      ...resend,
      async sendVerificationRequest(params) {
        await reserveLoginEmail(database, params.identifier, secret);
        await resend.sendVerificationRequest(params);
      },
    }],
    pages: { signIn: "/login", verifyRequest: "/acesso", error: "/login" },
    callbacks: {
      session({ session, user }) {
        return {
          expires: session.expires,
          user: { id: user.id, name: user.name, email: user.email, image: user.image },
        };
      },
    },
    logger: {
      error(error) {
        console.error("Falha de autenticação", error.name);
      },
    },
  };
});
