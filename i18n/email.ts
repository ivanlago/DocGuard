// Dicionários e montagem dos e-mails transacionais (Onda 1: pt-BR + en + es).
// pt-BR é a fonte; en/es são tipados a partir dele. Tradução assistida —
// revisão humana nativa pendente antes de divulgar cada idioma (ADR 0008).
//
// Fonte de idioma por destinatário, sem migração nova:
// - alertas de documentos/lotes (job, sem sessão): organizations.locale da
//   organização do alerta — é o idioma configurado da empresa; a preferência
//   pessoal vive só no cookie, inacessível no job. Coluna de preferência do
//   usuário fica como proposta futura (ver PLAN.md).
// - convite: locale de quem convida (cookie da sessão) > organizations.locale.
//   O convidado ainda não tem conta/preferência; o link já abre na rota do
//   idioma do e-mail.
// - link de acesso: cookie da requisição que pediu o link (como o código).
// Fallback sempre pt-BR. Remetente (EMAIL_FROM) não muda aqui.

import { getAuthCopy } from "./auth";
import { isLocale, localizedPath, type Locale } from "./locales";

/** Normaliza candidatos ("pt", "en-US", "es-419"...) para um Locale suportado. */
export function resolveEmailLocale(...candidates: (string | null | undefined)[]): Locale {
  for (const candidate of candidates) {
    if (!candidate) continue;
    if (isLocale(candidate)) return candidate;
    const base = candidate.trim().toLowerCase().split(/[-_]/)[0];
    if (base === "pt") return "pt-BR";
    if (base === "en") return "en";
    if (base === "es") return "es";
  }
  return "pt-BR";
}

const ptBR = {
  documentAlert: {
    subjectOne: "Expirion — alerta de vencimento de documento",
    subjectMany: "Expirion — {count} documentos com vencimento próximo",
    intro: "Há alertas de vencimento de documentos em {organization}:",
    item: "- {title} — validade {date} ({situation})",
    overdue: "vencido há {days}",
    dueToday: "vence hoje",
    dueIn: "vence em {days}",
    dayOne: "{count} dia",
    dayOther: "{count} dias",
    details: "Consulte os detalhes com sua conta: {url}",
  },
  batchAlert: {
    subjectOverdue: "Expirion — lote vencido sem providência",
    subject: "Expirion — alerta de validade",
    body: "Há um alerta de validade no Expirion. Consulte os detalhes com sua conta: {url}",
  },
  invitation: {
    subject: "Convite para participar de {organization} no Expirion",
    intro: "Você foi convidado para participar de {organization} no Expirion como {role}.",
    accept: "Aceite o convite entrando ou criando uma conta com este e-mail ({email}):",
    acceptButton: "Aceitar convite",
    expiry: "O link é de uso único e expira em {date} ({days}).",
    ignore: "Se você não esperava este convite, pode ignorá-lo.",
  },
  accessLink: {
    signupLabel: "Confirmar cadastro",
    loginLabel: "Entrar no Expirion",
    signupSubject: "Confirme seu cadastro no Expirion",
    loginSubject: "Seu link de acesso ao Expirion",
    signupIntro: "Confirme seu e-mail para continuar o cadastro.",
    loginIntro: "Abra o link para continuar o acesso à sua conta.",
    expiry: "O link é de uso único e expira em 15 minutos.",
    ignore: "Se você não solicitou este e-mail, pode ignorá-lo.",
  },
};

export type EmailCopy = typeof ptBR;

const en: EmailCopy = {
  documentAlert: {
    subjectOne: "Expirion — document expiration alert",
    subjectMany: "Expirion — {count} documents expiring soon",
    intro: "There are document expiration alerts at {organization}:",
    item: "- {title} — expires {date} ({situation})",
    overdue: "expired {days} ago",
    dueToday: "expires today",
    dueIn: "expires in {days}",
    dayOne: "{count} day",
    dayOther: "{count} days",
    details: "See the details in your account: {url}",
  },
  batchAlert: {
    subjectOverdue: "Expirion — expired batch with no action taken",
    subject: "Expirion — expiration alert",
    body: "There is an expiration alert in Expirion. See the details in your account: {url}",
  },
  invitation: {
    subject: "Invitation to join {organization} on Expirion",
    intro: "You have been invited to join {organization} on Expirion as {role}.",
    accept: "Accept the invitation by signing in or creating an account with this email ({email}):",
    acceptButton: "Accept invitation",
    expiry: "The link can be used once and expires on {date} ({days}).",
    ignore: "If you were not expecting this invitation, you can ignore it.",
  },
  accessLink: {
    signupLabel: "Confirm sign-up",
    loginLabel: "Sign in to Expirion",
    signupSubject: "Confirm your Expirion account",
    loginSubject: "Your Expirion sign-in link",
    signupIntro: "Confirm your email to continue creating your account.",
    loginIntro: "Open the link to continue signing in to your account.",
    expiry: "The link can be used once and expires in 15 minutes.",
    ignore: "If you did not request this email, you can ignore it.",
  },
};

const es: EmailCopy = {
  documentAlert: {
    subjectOne: "Expirion — alerta de vencimiento de documento",
    subjectMany: "Expirion — {count} documentos con vencimiento próximo",
    intro: "Hay alertas de vencimiento de documentos en {organization}:",
    item: "- {title} — vence el {date} ({situation})",
    overdue: "vencido hace {days}",
    dueToday: "vence hoy",
    dueIn: "vence en {days}",
    dayOne: "{count} día",
    dayOther: "{count} días",
    details: "Consulta los detalles con tu cuenta: {url}",
  },
  batchAlert: {
    subjectOverdue: "Expirion — lote vencido sin acción",
    subject: "Expirion — alerta de vencimiento",
    body: "Hay una alerta de vencimiento en Expirion. Consulta los detalles con tu cuenta: {url}",
  },
  invitation: {
    subject: "Invitación para participar en {organization} en Expirion",
    intro: "Te invitaron a participar en {organization} en Expirion como {role}.",
    accept: "Acepta la invitación iniciando sesión o creando una cuenta con este correo ({email}):",
    acceptButton: "Aceptar invitación",
    expiry: "El enlace es de un solo uso y vence el {date} ({days}).",
    ignore: "Si no esperabas esta invitación, puedes ignorarla.",
  },
  accessLink: {
    signupLabel: "Confirmar registro",
    loginLabel: "Iniciar sesión en Expirion",
    signupSubject: "Confirma tu registro en Expirion",
    loginSubject: "Tu enlace de acceso a Expirion",
    signupIntro: "Confirma tu correo para continuar el registro.",
    loginIntro: "Abre el enlace para continuar el acceso a tu cuenta.",
    expiry: "El enlace es de un solo uso y vence en 15 minutos.",
    ignore: "Si no solicitaste este correo, puedes ignorarlo.",
  },
};

export const emailDictionaries: Record<Locale, EmailCopy> = { "pt-BR": ptBR, en, es };

export function getEmailCopy(locale: Locale): EmailCopy {
  return emailDictionaries[locale];
}

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match);
}

export const escapeEmailHtml = (value: string) => value
  .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;");

function formatDays(locale: Locale, copy: EmailCopy["documentAlert"], count: number): string {
  const plural = new Intl.PluralRules(locale).select(count) === "one";
  return fill(plural ? copy.dayOne : copy.dayOther, {
    count: new Intl.NumberFormat(locale).format(count),
  });
}

/** Data civil (YYYY-MM-DD) no formato curto do idioma, sem deslocar o dia. */
export function formatEmailCivilDate(locale: Locale, value: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" })
    .format(new Date(`${value}T12:00:00Z`));
}

export type BuiltEmail = { subject: string; text: string; html?: string };

export function buildDocumentAlertEmail(
  locale: Locale,
  input: {
    organizationName: string;
    items: { title: string; expiryDate: string; remainingDays: number }[];
    url: string;
  },
): BuiltEmail {
  const copy = getEmailCopy(locale).documentAlert;
  const situation = (remaining: number) => remaining < 0
    ? fill(copy.overdue, { days: formatDays(locale, copy, -remaining) })
    : remaining === 0
      ? copy.dueToday
      : fill(copy.dueIn, { days: formatDays(locale, copy, remaining) });
  const lines = input.items.map((item) => fill(copy.item, {
    title: item.title,
    date: formatEmailCivilDate(locale, item.expiryDate),
    situation: situation(item.remainingDays),
  }));
  return {
    subject: input.items.length === 1
      ? copy.subjectOne
      : fill(copy.subjectMany, { count: new Intl.NumberFormat(locale).format(input.items.length) }),
    text: [
      fill(copy.intro, { organization: input.organizationName }),
      "",
      ...lines,
      "",
      fill(copy.details, { url: input.url }),
    ].join("\n"),
  };
}

export function buildBatchAlertEmail(
  locale: Locale,
  input: { overdue: boolean; url: string },
): BuiltEmail {
  const copy = getEmailCopy(locale).batchAlert;
  return {
    subject: input.overdue ? copy.subjectOverdue : copy.subject,
    text: fill(copy.body, { url: input.url }),
  };
}

export function buildInvitationEmail(
  locale: Locale,
  input: {
    organizationName: string;
    role: keyof ReturnType<typeof getAuthCopy>["roles"]["labels"];
    email: string;
    link: string;
    expiresAt: Date;
    lifetimeDays: number;
  },
): BuiltEmail {
  const copy = getEmailCopy(locale).invitation;
  const role = getAuthCopy(locale).roles.labels[input.role];
  const expires = new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(input.expiresAt);
  const days = formatDays(locale, getEmailCopy(locale).documentAlert, input.lifetimeDays);
  const subject = fill(copy.subject, { organization: input.organizationName });
  const intro = fill(copy.intro, { organization: input.organizationName, role });
  const accept = fill(copy.accept, { email: input.email });
  const expiry = fill(copy.expiry, { date: expires, days });
  const text = [intro, "", accept, input.link, "", expiry, copy.ignore].join("\n");
  const html = `<html lang="${locale}"><body><h1>${escapeEmailHtml(subject)}</h1>`
    + `<p>${escapeEmailHtml(intro)}</p>`
    + `<p>${escapeEmailHtml(accept)}</p>`
    + `<p><a href="${escapeEmailHtml(input.link)}">${escapeEmailHtml(copy.acceptButton)}</a></p>`
    + `<p>${escapeEmailHtml(expiry)} ${escapeEmailHtml(copy.ignore)}</p></body></html>`;
  return { subject, text, html };
}

export function buildAccessLinkEmail(
  locale: Locale,
  input: { signup: boolean; url: string },
): BuiltEmail & { label: string } {
  const copy = getEmailCopy(locale).accessLink;
  const label = input.signup ? copy.signupLabel : copy.loginLabel;
  const subject = input.signup ? copy.signupSubject : copy.loginSubject;
  const intro = input.signup ? copy.signupIntro : copy.loginIntro;
  return {
    label,
    subject,
    text: [intro, input.url, copy.expiry, copy.ignore].join("\n\n"),
    html: `<html lang="${locale}"><body><h1>${escapeEmailHtml(subject)}</h1>`
      + `<p>${escapeEmailHtml(intro)}</p>`
      + `<p><a href="${escapeEmailHtml(input.url)}">${escapeEmailHtml(label)}</a></p>`
      + `<p>${escapeEmailHtml(copy.expiry)}</p><p>${escapeEmailHtml(copy.ignore)}</p></body></html>`,
  };
}

/** Link do convite já na rota do idioma do e-mail. */
export function invitationLink(locale: Locale, appUrl: string, token: string): string {
  return new URL(localizedPath(locale, `/convite/${token}`), appUrl).toString();
}
