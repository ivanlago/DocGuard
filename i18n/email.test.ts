import { describe, expect, it } from "vitest";
import {
  buildAccessLinkEmail, buildBatchAlertEmail, buildDocumentAlertEmail,
  buildInvitationEmail, invitationLink, resolveEmailLocale,
} from "./email";
import { stripeLocale, stripeLocales } from "../services/stripe-billing";
import { localeCurrency } from "./locales";

describe("resolveEmailLocale", () => {
  it("aceita locales suportados e normaliza variantes", () => {
    expect(resolveEmailLocale("en")).toBe("en");
    expect(resolveEmailLocale("es-419")).toBe("es");
    expect(resolveEmailLocale("en-US")).toBe("en");
    expect(resolveEmailLocale("pt")).toBe("pt-BR");
    expect(resolveEmailLocale("pt-PT")).toBe("pt-BR");
  });

  it("usa o primeiro candidato válido e cai em pt-BR", () => {
    expect(resolveEmailLocale(null, "es")).toBe("es");
    expect(resolveEmailLocale("fr", "en")).toBe("en");
    expect(resolveEmailLocale(undefined, null, "")).toBe("pt-BR");
    expect(resolveEmailLocale("fr")).toBe("pt-BR");
  });
});

describe("e-mails transacionais por idioma", () => {
  it("alerta de documentos: assunto, plural e data via Intl", () => {
    const one = buildDocumentAlertEmail("en", {
      organizationName: "Acme",
      items: [{ title: "License", expiryDate: "2026-12-22", remainingDays: 1 }],
      url: "https://expirion.cloud/workspace/x/vencimentos",
    });
    expect(one.subject).toBe("Expirion — document expiration alert");
    expect(one.text).toContain("expires in 1 day");
    expect(one.text).toContain("Dec 22, 2026");

    const many = buildDocumentAlertEmail("es", {
      organizationName: "Acme",
      items: [
        { title: "Licencia", expiryDate: "2026-12-20", remainingDays: -2 },
        { title: "Contrato", expiryDate: "2026-12-21", remainingDays: 0 },
      ],
      url: "https://expirion.cloud/workspace/x/vencimentos",
    });
    expect(many.subject).toContain("2 documentos");
    expect(many.text).toContain("vencido hace 2 días");
    expect(many.text).toContain("vence hoy");
    expect(many.text).toContain("20 dic 2026");
  });

  it("alerta de lote vencido e próximo", () => {
    expect(buildBatchAlertEmail("pt-BR", { overdue: true, url: "u" }).subject)
      .toBe("Expirion — lote vencido sem providência");
    expect(buildBatchAlertEmail("en", { overdue: false, url: "u" }).text)
      .toContain("expiration alert");
    expect(buildBatchAlertEmail("es", { overdue: true, url: "u" }).subject)
      .toContain("lote vencido");
  });

  it("convite: papel, expiração e link no idioma", () => {
    const email = buildInvitationEmail("en", {
      organizationName: "Acme <Ltda>",
      role: "editor",
      email: "a@b.test",
      link: invitationLink("en", "https://expirion.cloud", "tok"),
      expiresAt: new Date("2026-12-28T12:00:00Z"),
      lifetimeDays: 7,
    });
    expect(email.subject).toContain("Invitation to join Acme <Ltda>");
    expect(email.text).toContain("as Editor");
    expect(email.text).toContain("https://expirion.cloud/en/convite/tok");
    expect(email.text).toContain("7 days");
    expect(email.html).toContain('lang="en"');
    expect(email.html).toContain("Acme &lt;Ltda&gt;");
    expect(invitationLink("pt-BR", "https://expirion.cloud", "tok"))
      .toBe("https://expirion.cloud/convite/tok");
  });

  it("link de acesso login e cadastro", () => {
    const login = buildAccessLinkEmail("es", { signup: false, url: "https://x.test/a" });
    expect(login.subject).toBe("Tu enlace de acceso a Expirion");
    expect(login.html).toContain('lang="es"');
    const signup = buildAccessLinkEmail("pt-BR", { signup: true, url: "https://x.test/a" });
    expect(signup.subject).toBe("Confirme seu cadastro no Expirion");
    expect(signup.label).toBe("Confirmar cadastro");
  });
});

describe("stripeLocale", () => {
  it("mapeia os 3 idiomas e usa fallback da organização", () => {
    expect(stripeLocales).toEqual({ "pt-BR": "pt-BR", en: "en", es: "es" });
    expect(stripeLocale("en")).toBe("en");
    expect(stripeLocale(null, "es")).toBe("es");
    expect(stripeLocale("fr", null)).toBe("pt-BR");
  });
});

describe("localeCurrency", () => {
  it("espanhol em USD (LatAm); EUR segue no catálogo, não é padrão", () => {
    expect(localeCurrency).toEqual({ "pt-BR": "BRL", en: "USD", es: "USD" });
  });
});
