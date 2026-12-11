import NextAuth from "next-auth";
import type { DefaultSession } from "next-auth";
import Resend from "next-auth/providers/resend";
import { createHmac } from "node:crypto";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { z } from "zod";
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

const loginProvider = "resend";
const signupProvider = "resend-cadastro";
const accessEmail = z.email().max(254);

export const sessionLifetime = 7 * 86400;

export function sessionCookieName(secure: boolean) {
  return (secure ? "__Secure-" : "") + "authjs.session-token";
}

export const { handlers, auth, signIn, signOut } = NextAuth((request) => {
  const secret = process.env.AUTH_SECRET;
  if (!secret || !authAvailable()) return { providers: [] };
  const authSecret = secret;
  const database = getDatabase();
  const adapter = DrizzleAdapter(database, {
    accountsTable: accounts,
    sessionsTable: sessions,
    usersTable: users,
    verificationTokensTable: verificationTokens,
  });
  function emailProvider(id: string) {
    const signup = id === signupProvider;
    const label = signup ? "Confirmar cadastro" : "Entrar no Expirion";
    const subject = signup ? "Confirme seu cadastro no Expirion" : "Seu link de acesso ao Expirion";
    const intro = signup ? "Confirme seu e-mail para continuar o cadastro." : "Abra o link para continuar o acesso à sua conta.";
    const expiry = "O link é de uso único e expira em 15 minutos.";
    const footer = "Se você não solicitou este e-mail, pode ignorá-lo.";
    return {
      ...Resend({ apiKey: process.env.RESEND_API_KEY, from: process.env.EMAIL_FROM, maxAge: 15 * 60 }),
      id,
      name: label,
      secret: createHmac("sha256", authSecret).update("DocGuard email intent v1:" + id).digest("hex"),
      normalizeIdentifier(identifier: string) {
        return accessEmail.parse(identifier.normalize("NFKC").trim().toLowerCase());
      },
      async sendVerificationRequest({ identifier, url }: { identifier: string; url: string }) {
        await reserveLoginEmail(database, identifier, authSecret);
        const href = url.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
        const response = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            from: process.env.EMAIL_FROM, to: identifier, subject,
            text: [intro, url, expiry, footer].join("\n\n"),
            html: `<html lang="pt-BR"><body><h1>${subject}</h1><p>${intro}</p><p><a href="${href}">${label}</a></p><p>${expiry}</p><p>${footer}</p></body></html>`,
          }),
        });
        if (!response.ok) throw new Error("Falha no envio do link de acesso.");
      },
    };
  }

  return {
    adapter: {
      ...adapter,
      async createUser(user) {
        if (request?.nextUrl.pathname !== "/api/auth/callback/" + signupProvider) {
          throw new Error("Criação de conta exige um link de cadastro.");
        }
        return adapter.createUser!(user);
      },
    },
    session: { strategy: "database", maxAge: sessionLifetime },
    providers: [emailProvider(loginProvider), emailProvider(signupProvider)],
    pages: { signIn: "/login", verifyRequest: "/acesso", error: "/login" },
    callbacks: {
      signIn({ user, account, email }) {
        const provider = account?.provider;
        if (provider !== loginProvider && provider !== signupProvider) return false;
        const registered = "emailVerified" in user && !!user.emailVerified;
        if (provider === loginProvider ? registered : !registered) return true;
        // Use the same confirmation page so a request does not reveal whether an account exists.
        return email?.verificationRequest ? "/api/auth/verify-request?provider=" + provider + "&type=email" : false;
      },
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
