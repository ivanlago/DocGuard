import { createHmac, timingSafeEqual } from "node:crypto";

export const googleLinkCookie = "expirion-google-link";
export const googleLinkLifetime = 600;

export function googleLoginAvailable() {
  return !!(process.env.AUTH_GOOGLE_ID?.trim() && process.env.AUTH_GOOGLE_SECRET?.trim());
}

export function googleLinkProof(sessionToken: string, secret: string, expires: number) {
  const signature = createHmac("sha256", secret).update("expirion:google-link:v1:" + expires + ":" + sessionToken).digest("hex");
  return expires + "." + signature;
}

export function validGoogleLink(proof: string | undefined, sessionToken: string, secret: string, now = Date.now()) {
  if (!proof || !/^\d{13}\.[a-f0-9]{64}$/.test(proof)) return false;
  const expires = Number(proof.slice(0, 13));
  return expires > now && expires <= now + googleLinkLifetime * 1000
    && timingSafeEqual(Buffer.from(proof), Buffer.from(googleLinkProof(sessionToken, secret, expires)));
}
