import { createHmac, timingSafeEqual } from "node:crypto";
import type { SocialProvider } from "./social-login";

export const googleLinkCookie = "expirion-google-link";
export const googleLinkLifetime = 600;

export function googleLinkProof(sessionToken: string, secret: string, expires: number, provider: SocialProvider = "google") {
  const signature = createHmac("sha256", secret).update(`expirion:oauth-link:v2:${provider}:${expires}:${sessionToken}`).digest("hex");
  return expires + "." + signature;
}

export function validGoogleLink(proof: string | undefined, sessionToken: string, secret: string, now = Date.now(), provider: SocialProvider = "google") {
  if (!proof || !/^\d{13}\.[a-f0-9]{64}$/.test(proof)) return false;
  const expires = Number(proof.slice(0, 13));
  return expires > now && expires <= now + googleLinkLifetime * 1000
    && timingSafeEqual(Buffer.from(proof), Buffer.from(googleLinkProof(sessionToken, secret, expires, provider)));
}
