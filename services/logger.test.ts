import { afterEach, describe, expect, it, vi } from "vitest";
import { buildLogEntry, logger, maskEmail, parseSentryDsn, reportToSentry } from "./logger";

afterEach(() => {
  vi.restoreAllMocks();
  delete process.env.SENTRY_DSN;
  delete process.env.LOG_LEVEL;
});

describe("logger estruturado", () => {
  it("monta entrada JSON com nível, evento e contexto", () => {
    const entry = buildLogEntry("info", "stripe.webhook_processed", {
      organizationId: "org-1", durationMs: 42,
    });
    expect(entry).toMatchObject({
      level: "info", event: "stripe.webhook_processed", service: "expirion",
      organizationId: "org-1", durationMs: 42,
    });
    expect(() => JSON.stringify(entry)).not.toThrow();
    expect(entry.ts).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it("redige chaves sensíveis e mascara e-mails e chaves em texto", () => {
    const entry = buildLogEntry("warn", "teste", {
      authorization: "Bearer abc",
      apiKey: "re_1234567890",
      nested: { token: "segredo", ok: "valor" },
      message: "falha para maria@empresa.com.br com sk_live_1234567890 e Bearer xyz",
      databaseUrl: "postgres://usuario:senha@host/banco",
    });
    const text = JSON.stringify(entry);
    expect(text).not.toContain("abc");
    expect(text).not.toContain("re_1234567890");
    expect(text).not.toContain("segredo");
    expect(text).not.toContain("maria@empresa.com.br");
    expect(text).not.toContain("sk_live_1234567890");
    expect(text).not.toContain("usuario:senha");
    expect(entry.message).toContain("m***@empresa.com.br");
    expect(maskEmail("a@b.com")).toBe("a***@b.com");
  });

  it("serializa erro sem stack e com digest/código", () => {
    const error = Object.assign(new Error("boom maria@empresa.com"), {
      digest: "abc123", code: "23505",
    });
    const entry = buildLogEntry("error", "request.error", { error });
    expect(entry.error).toEqual({
      name: "Error", message: "boom m***@empresa.com", digest: "abc123", code: "23505",
    });
    expect(JSON.stringify(entry)).not.toContain("at Object");
  });

  it("respeita LOG_LEVEL e escreve JSON no console", () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
    process.env.LOG_LEVEL = "warn";
    logger.info("ignorado");
    expect(log).not.toHaveBeenCalled();
    process.env.LOG_LEVEL = "info";
    logger.info("job.daily_completed", { created: 3 });
    expect(log).toHaveBeenCalledOnce();
    expect(JSON.parse(String(log.mock.calls[0][0]))).toMatchObject({
      level: "info", event: "job.daily_completed", created: 3,
    });
  });
});

describe("Sentry opcional", () => {
  it("sem DSN (ou DSN inválida) não envia nada", async () => {
    const fetchImpl = vi.fn(async () => new Response(null, { status: 200 }));
    const entry = buildLogEntry("error", "teste.erro", { error: new Error("boom") });
    await expect(reportToSentry(entry, undefined, fetchImpl as never)).resolves.toBe(false);
    await expect(reportToSentry(entry, "não-é-url", fetchImpl as never)).resolves.toBe(false);
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(parseSentryDsn("https://chave@o1.ingest.sentry.io/42")).toEqual({
      envelopeUrl: "https://o1.ingest.sentry.io/api/42/envelope/",
      publicKey: "chave",
    });
  });

  it("com DSN envia envelope sanitizado e nunca lança em falha de rede", async () => {
    const fetchImpl = vi.fn(async () => new Response(null, { status: 200 }));
    const entry = buildLogEntry("error", "stripe.webhook_failed", {
      error: new Error("falha maria@empresa.com"),
    });
    await expect(
      reportToSentry(entry, "https://chave@o1.ingest.sentry.io/42", fetchImpl as never),
    ).resolves.toBe(true);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://o1.ingest.sentry.io/api/42/envelope/");
    expect(String(init.body)).not.toContain("maria@empresa.com");
    expect(String(init.body)).toContain("stripe.webhook_failed");

    const failing = vi.fn(async () => { throw new Error("rede caiu"); });
    await expect(
      reportToSentry(entry, "https://chave@o1.ingest.sentry.io/42", failing as never),
    ).resolves.toBe(false);
  });

  it("logger.error sem SENTRY_DSN só escreve o JSON", async () => {
    const errorLog = vi.spyOn(console, "error").mockImplementation(() => undefined);
    await logger.error("job.daily_failed", { error: new Error("boom") });
    expect(errorLog).toHaveBeenCalledOnce();
    expect(JSON.parse(String(errorLog.mock.calls[0][0]))).toMatchObject({
      level: "error", event: "job.daily_failed",
    });
  });
});
