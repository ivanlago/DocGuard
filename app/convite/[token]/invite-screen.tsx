import Link from "next/link";
import { redirect } from "next/navigation";
import { authAvailable, signOut } from "../../../auth";
import { getDatabase } from "../../../db/client";
import type { InvitableRole } from "../../../domain/permissions";
import { getAuthCopy } from "../../../i18n/auth";
import { localizedPath, type Locale } from "../../../i18n/locales";
import { acceptInvitation, InvitationError, readInvitationByToken } from "../../../services/invitations";
import { LanguageSelector } from "../../public/language-selector";
import { mfaRequired, readEmailSession, verifiedWorkspaceSession } from "../../workspace/session";

// Tela de aceite compartilhada entre /convite/[token] (idioma do cookie) e
// /en|es/convite/[token] (locale explícito da rota). O retorno pós-login
// aponta para a mesma rota localizada, para o idioma acompanhar o aceite.

async function accept(locale: Locale, token: string) {
  "use server";
  const returnTo = localizedPath(locale, "/convite/" + token);
  const session = await readEmailSession();
  if (!session) redirect(localizedPath(locale, "/login") + "?retorno=" + returnTo);
  if (mfaRequired() && !(await verifiedWorkspaceSession(session.user.id))) {
    redirect("/mfa?retorno=" + returnTo);
  }
  let organizationId: string;
  try {
    const accepted = await acceptInvitation(getDatabase(), session.user.id, token);
    organizationId = accepted.organizationId;
  } catch (error) {
    if (error instanceof InvitationError) redirect(returnTo + "?erro=" + error.reason);
    throw error;
  }
  redirect("/workspace/" + organizationId);
}

async function switchAccount(locale: Locale, token: string) {
  "use server";
  const returnTo = localizedPath(locale, "/convite/" + token);
  await signOut({ redirectTo: localizedPath(locale, "/login") + "?retorno=" + returnTo });
}

export async function InviteScreen({ locale, token, erro }: {
  locale: Locale; token: string; erro?: string;
}) {
  const copy = getAuthCopy(locale);
  const errorMessages: Record<string, string> = {
    invalid: copy.invite.errors.invalid,
    expired: copy.invite.errors.expired,
    revoked: copy.invite.errors.revoked,
    accepted: copy.invite.errors.accepted,
    "email-mismatch": copy.invite.errors.emailMismatch,
    unverified: copy.invite.errors.unverified,
  };
  const error = erro && Object.hasOwn(errorMessages, erro) ? errorMessages[erro] : undefined;
  const invitation = authAvailable()
    ? await readInvitationByToken(getDatabase(), token)
    : null;
  const session = invitation?.status === "pending" ? await readEmailSession() : null;
  const sessionEmail = session?.user.email?.trim().toLowerCase();
  const matches = !!session && sessionEmail === invitation?.email;
  const expires = invitation
    ? new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(invitation.expiresAt)
    : undefined;
  const returnTo = localizedPath(locale, "/convite/" + token);

  return <main className="wrap section"><div className="card access">
    <Link href={localizedPath(locale, "/")}>← {copy.common.home}</Link>
    <h1>{copy.invite.title}</h1>
    {error && <p role="alert">{error}</p>}
    {!authAvailable() ? <p>{copy.invite.notConfigured}</p>
      : !invitation ? <p role="alert">{errorMessages.invalid}</p>
      : invitation.status !== "pending" ? <>
          <p role="alert">{errorMessages[invitation.status]}</p>
          <p className="access-switch"><Link href={localizedPath(locale, "/login")}>{copy.invite.signInToExpirion}</Link></p>
        </>
      : <>
          <p>{copy.invite.invitedPrefix}<strong>{invitation.organizationName}</strong>{copy.invite.invitedMiddle}
            <strong>{copy.roles.labels[invitation.role]}</strong>{copy.invite.invitedSuffix}</p>
          <p className="muted">{copy.roles.descriptions[invitation.role as InvitableRole]}</p>
          <p className="muted">{copy.invite.validForPrefix}<strong>{invitation.email}</strong>{copy.invite.validUntilMiddle}{expires}{copy.invite.validSuffix}</p>
          {!session ? <>
            <p>{copy.invite.signInOrCreate}</p>
            <div className="workspace-actions">
              <Link className="button" href={localizedPath(locale, "/login") + "?retorno=" + returnTo}>{copy.common.signIn}</Link>
              <Link className="quiet-button" href={localizedPath(locale, "/cadastro") + "?retorno=" + returnTo}>{copy.common.createAccount}</Link>
            </div>
          </> : matches ? <>
            <p>{copy.invite.connectedAsPrefix}<strong>{session.user.email}</strong>{copy.invite.connectedAsSuffix}</p>
            <form action={accept.bind(null, locale, token)} className="workspace-actions">
              <button className="button" type="submit">{copy.invite.accept}</button>
            </form>
          </> : <>
            <p role="alert">{copy.invite.mismatchPrefix}<strong>{session.user.email}</strong>{copy.invite.mismatchMiddle}
              <strong>{invitation.email}</strong>{copy.invite.mismatchSuffix}</p>
            <form action={switchAccount.bind(null, locale, token)} className="workspace-actions">
              <button className="button" type="submit">{copy.invite.switchAccount}</button>
            </form>
          </>}
        </>}
    <LanguageSelector
      locale={locale}
      path={"/convite/" + token + (erro ? "?erro=" + erro : "")}
      label={copy.common.languageLabel}
    />
  </div></main>;
}
