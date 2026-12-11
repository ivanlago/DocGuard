import { authAvailable } from "../auth";

export function passkeyOrigin() {
  if (process.env.PASSKEYS_ENABLED !== "true" || process.env.MFA_REQUIRED !== "true" || !authAvailable()) return null;
  return new URL(process.env.AUTH_URL!);
}
