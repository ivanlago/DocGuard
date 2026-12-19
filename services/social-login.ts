export const socialProviders = {
  google: { label: "Google", idKey: "AUTH_GOOGLE_ID", secretKey: "AUTH_GOOGLE_SECRET" },
  "microsoft-entra-id": { label: "Microsoft", idKey: "AUTH_MICROSOFT_ENTRA_ID_ID", secretKey: "AUTH_MICROSOFT_ENTRA_ID_SECRET" },
  facebook: { label: "Facebook", idKey: "AUTH_FACEBOOK_ID", secretKey: "AUTH_FACEBOOK_SECRET" },
} as const;

export type SocialProvider = keyof typeof socialProviders;

export function isSocialProvider(value: unknown): value is SocialProvider {
  return typeof value === "string" && Object.hasOwn(socialProviders, value);
}

export function socialCredentials(provider: SocialProvider) {
  const { idKey, secretKey } = socialProviders[provider];
  const clientId = process.env[idKey]?.trim();
  const clientSecret = process.env[secretKey]?.trim();
  return clientId && clientSecret ? { clientId, clientSecret } : null;
}

export function enabledSocialProviders() {
  return (Object.keys(socialProviders) as SocialProvider[]).filter(socialCredentials);
}
