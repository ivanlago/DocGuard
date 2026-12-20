import NextAuth from "next-auth";
import type { DefaultSession } from "next-auth";
import Resend from "next-auth/providers/resend";
import Google from "next-auth/providers/google";
import MicrosoftEntraID from "next-auth/providers/microsoft-entra-id";
import Facebook from "next-auth/providers/facebook";
import { createHmac } from "node:crypto";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { z } from "zod";
import { getDatabase } from "./db/client";
import { accounts, sessions, users, verificationTokens } from "./db/schema";
import { reserveLoginEmail } from "./services/auth-email-limit";
import { googleLinkCookie, linkVerifiedGmail, validGoogleLink, verifiedGmailAddress } from "./services/google-login";
import { isSocialProvider, socialCredentials } from "./services/social-login";
import { readMfaSession } from "./services/mfa";
import { emailCodeEnabled } from "./services/email-access";
import { logger } from "./services/logger";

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
  const google = socialCredentials("google");
  const microsoft = socialCredentials("microsoft-entra-id");
  const facebook = socialCredentials("facebook");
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
        if (!response.ok) {
          await logger.error("email.access_link_failed", { provider: id, providerStatus: response.status });
          throw new Error("Falha no envio do link de acesso.");
        }
        logger.info("email.access_link_sent", { provider: id });
      },
    };
  }

  return {
    adapter: {
      ...adapter,
      async createUser(user) {
        if (request?.nextUrl.pathname === "/api/auth/callback/google" && google) {
          // The OAuth callback only reaches the adapter after checking Google's verified profile.
          return adapter.createUser!({ ...user, emailVerified: new Date() });
        }
        if (request?.nextUrl.pathname !== "/api/auth/callback/" + signupProvider) {
          throw new Error("Criação de conta exige um link de cadastro.");
        }
        return adapter.createUser!(user);
      },
    },
    session: { strategy: "database", maxAge: sessionLifetime },
    providers: [
      ...(emailCodeEnabled() ? [] : [emailProvider(loginProvider), emailProvider(signupProvider)]),
      ...(google ? [Google({
        ...google,
        authorization: { params: { scope: "openid email profile", prompt: "select_account" } },
        checks: ["pkce", "state", "nonce"],
        account: () => ({}),
        profile(profile) {
          return { id: profile.sub, email: accessEmail.parse(profile.email.trim().toLowerCase()), name: profile.name };
        },
      })] : []),
      ...(microsoft ? [MicrosoftEntraID({
        ...microsoft, checks: ["pkce", "state", "nonce"], account: () => ({}),
        authorization: { params: { scope: "openid profile email", prompt: "select_account" } },
        profile(profile) { return { id: profile.sub, name: profile.name, email: null }; },
      })] : []),
      ...(facebook ? [Facebook({
        ...facebook, checks: ["state"], account: () => ({}),
        authorization: { params: { scope: "public_profile" } },
        profile(profile) { return { id: profile.id, name: profile.name, email: null }; },
      })] : []),
    ],
    pages: { signIn: "/login", verifyRequest: "/acesso", error: "/login" },
    callbacks: {
      async signIn({ user, account, email, profile }) {
        const provider = account?.provider;
        if (account && isSocialProvider(account.provider)) {
          const social = account.provider;
          if (!request || !account.providerAccountId) return false;
          if (social === "google" && (profile?.email_verified !== true || profile.sub !== account.providerAccountId
            || typeof profile.email !== "string" || !user.email)) return false;
          const secure = new URL(process.env.AUTH_URL!).protocol === "https:";
          const token = request.cookies.get(sessionCookieName(secure))?.value;
          const proof = request.cookies.get(googleLinkCookie + "-" + social)?.value;
          const current = token ? await adapter.getSessionAndUser!(token) : null;
          const linked = await adapter.getUserByAccount!({ provider: account.provider, providerAccountId: account.providerAccountId });
          const gmail = social === "google" ? verifiedGmailAddress(profile,account.providerAccountId) : null;
          if (!token || !current || current.session.expires <= new Date()) {
            if (proof) return false;
            if (linked) return true;
            if (gmail && gmail === user.email) {
              const existing = await adapter.getUserByEmail!(gmail);
              if (!existing || await linkVerifiedGmail(database,gmail,account.providerAccountId)) return true;
            }
            console.info("Vínculo OAuth recusado",social,"sem sessão compatível");
            return "/login?error=OAuthAccountNotLinked";
          }
          if (linked) return linked.id === current.user.id;
          const explicitLink = validGoogleLink(proof, token, authSecret, Date.now(), social);
          if (!explicitLink && (!gmail || gmail !== current.user.email || !current.user.emailVerified)) {
            console.info("Vínculo OAuth recusado",social,"sessão sem prova de vínculo para a conta selecionada");
            return "/login?error=OAuthAccountNotLinked";
          }
          if (social === "google" && (typeof profile?.email !== "string" || current.user.email !== profile.email.trim().toLowerCase())) return false;
          if (process.env.MFA_REQUIRED === "true" && !await readMfaSession(database, current.user.id, token)) return false;
          return explicitLink || !!gmail && await linkVerifiedGmail(database,gmail,account.providerAccountId);
        }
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
        const type = "type" in error && typeof error.type === "string" ? error.type : error.name;
        const check = type === "InvalidCheck" ? error.message.match(/^(state|pkceCodeVerifier|nonce) (cookie was missing|value could not be parsed)/)?.[0] : undefined;
        console.error("Falha de autenticação", type, check ?? "");
      },
    },
  };
});
