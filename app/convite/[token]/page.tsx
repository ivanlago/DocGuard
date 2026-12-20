import Link from "next/link";
import { redirect } from "next/navigation";
import { authAvailable, signOut } from "../../../auth";
import { getDatabase } from "../../../db/client";
import { roleDescriptions, roleLabels, type InvitableRole } from "../../../domain/permissions";
import { acceptInvitation, InvitationError, readInvitationByToken } from "../../../services/invitations";
import { mfaRequired, readEmailSession, verifiedWorkspaceSession } from "../../workspace/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Convite para equipe", robots: { index: false, follow: false } };

const errorMessages: Record<string, string> = {
  invalid: "Este convite não é válido. Confira o link ou peça um novo convite.",
  expired: "Este convite expirou. Peça para reenviarem o convite.",
  revoked: "Este convite foi revogado. Peça um novo convite se ainda precisar de acesso.",
  accepted: "Este convite já foi aceito. Entre com sua conta para abrir o painel.",
  "email-mismatch": "Este convite é para outro e-mail. Entre com o e-mail convidado para aceitar.",
  unverified: "Confirme seu e-mail antes de aceitar o convite.",
};

async function accept(token: string) {
  "use server";
  const session = await readEmailSession();
  if (!session) redirect("/login?retorno=/convite/" + token);
  if (mfaRequired() && !(await verifiedWorkspaceSession(session.user.id))) {
    redirect("/mfa?retorno=/convite/" + token);
  }
  let organizationId: string;
  try {
    const accepted = await acceptInvitation(getDatabase(), session.user.id, token);
    organizationId = accepted.organizationId;
  } catch (error) {
    if (error instanceof InvitationError) redirect("/convite/" + token + "?erro=" + error.reason);
    throw error;
  }
  redirect("/workspace/" + organizationId);
}

async function switchAccount(token: string) {
  "use server";
  await signOut({ redirectTo: "/login?retorno=/convite/" + token });
}

export default async function Convite({ params, searchParams }: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ erro?: string }>;
}) {
  const [{ token }, { erro }] = await Promise.all([params, searchParams]);
  const error = erro && Object.hasOwn(errorMessages, erro) ? errorMessages[erro] : undefined;
  const invitation = authAvailable()
    ? await readInvitationByToken(getDatabase(), token)
    : null;
  const session = invitation?.status === "pending" ? await readEmailSession() : null;
  const sessionEmail = session?.user.email?.trim().toLowerCase();
  const matches = !!session && sessionEmail === invitation?.email;
  const expires = invitation
    ? new Intl.DateTimeFormat("pt-BR", { dateStyle: "long" }).format(invitation.expiresAt)
    : undefined;

  return <main className="wrap section"><div className="card access">
    <Link href="/">← Página inicial</Link>
    <h1>Convite para equipe</h1>
    {error && <p role="alert">{error}</p>}
    {!authAvailable() ? <p>O acesso ainda não está configurado neste ambiente.</p>
      : !invitation ? <p role="alert">{errorMessages.invalid}</p>
      : invitation.status !== "pending" ? <>
          <p role="alert">{errorMessages[invitation.status]}</p>
          <p className="access-switch"><Link href="/login">Entrar no Expirion</Link></p>
        </>
      : <>
          <p>Você foi convidado para participar de <strong>{invitation.organizationName}</strong> como{" "}
            <strong>{roleLabels[invitation.role]}</strong>.</p>
          <p className="muted">{roleDescriptions[invitation.role as InvitableRole]}</p>
          <p className="muted">Convite para <strong>{invitation.email}</strong>, válido até {expires}.
            Só esse e-mail, verificado, pode aceitar.</p>
          {!session ? <>
            <p>Entre ou crie uma conta com o e-mail convidado para aceitar.</p>
            <div className="workspace-actions">
              <Link className="button" href={"/login?retorno=/convite/" + token}>Entrar</Link>
              <Link className="quiet-button" href={"/cadastro?retorno=/convite/" + token}>Criar conta</Link>
            </div>
          </> : matches ? <>
            <p>Você está conectado como <strong>{session.user.email}</strong>.</p>
            <form action={accept.bind(null, token)} className="workspace-actions">
              <button className="button" type="submit">Aceitar convite e abrir o painel</button>
            </form>
          </> : <>
            <p role="alert">Você está conectado como <strong>{session.user.email}</strong>, mas o convite é
              para <strong>{invitation.email}</strong>.</p>
            <form action={switchAccount.bind(null, token)} className="workspace-actions">
              <button className="button" type="submit">Sair e entrar com o e-mail convidado</button>
            </form>
          </>}
        </>}
  </div></main>;
}
