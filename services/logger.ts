// Logger estruturado: uma linha JSON por evento no stdout/stderr, que a
// Vercel coleta nos logs da função (buscável por "event", "level" etc.).
//
// Regras de segurança (valem para todo chamador):
// - Nunca passe segredos, tokens, senhas, cabeçalhos de autorização, URLs de
//   sessão (Checkout/Portal/convite/link de acesso) nem e-mails completos.
//   A sanitização abaixo é rede de segurança, não licença: chaves sensíveis
//   viram "[redigido]", e-mails em texto são mascarados e padrões óbvios de
//   chave (sk_..., Bearer ...) são removidos.
// - Contexto útil e seguro: rota, evento, organizationId, contagens,
//   durações, status HTTP do provedor e ids de evento da Stripe.
//
// Sentry (opcional, sem SDK): se SENTRY_DSN estiver definida, eventos de
// nível "error" também são enviados ao Sentry pelo endpoint de envelope
// (fetch simples, timeout curto, nunca lança). Sem a variável, nada sai do
// processo além do log JSON. Decisão e justificativa no ADR 0007; o passo a
// passo de ativação/validação está em docs/runbook-producao.md.

export type LogLevel = "debug" | "info" | "warn" | "error";
export type LogContext = Record<string, unknown>;

const levelOrder: Record<LogLevel, number> = { debug: 10, info: 20, warn: 30, error: 40 };

function minimumLevel(): number {
  const configured = process.env.LOG_LEVEL?.trim().toLowerCase();
  return configured && configured in levelOrder
    ? levelOrder[configured as LogLevel]
    : levelOrder.info;
}

const sensitiveKey =
  /(secret|token|password|passwd|authorization|cookie|api[_-]?key|dsn|credential|signature|private|session)/i;

const emailPattern = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const bearerPattern = /\bBearer\s+\S+/gi;
const keyPattern = /\b(?:sk|rk|whsec|re)_[A-Za-z0-9_-]{8,}\b/g;
const urlCredentialPattern = /(\b[a-z][a-z0-9+.-]*:\/\/)[^/@\s]+@/gi;

export function maskEmail(email: string): string {
  const at = email.indexOf("@");
  if (at <= 0) return "[e-mail]";
  return `${email[0]}***@${email.slice(at + 1)}`;
}

function sanitizeText(value: string): string {
  return value
    .replace(urlCredentialPattern, "$1[redigido]@")
    .replace(bearerPattern, "Bearer [redigido]")
    .replace(keyPattern, "[redigido]")
    .replace(emailPattern, match => maskEmail(match))
    .slice(0, 500);
}

export function sanitizeContext(value: unknown, depth = 0): unknown {
  if (typeof value === "string") return sanitizeText(value);
  if (typeof value === "number" || typeof value === "boolean" || value === null) return value;
  if (value instanceof Date) return value.toISOString();
  if (value instanceof Error) return serializeError(value);
  if (Array.isArray(value)) {
    return depth >= 3 ? "[...]" : value.slice(0, 20).map(item => sanitizeContext(item, depth + 1));
  }
  if (typeof value === "object") {
    if (depth >= 3) return "[...]";
    const result: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      result[key] = sensitiveKey.test(key) ? "[redigido]" : sanitizeContext(entry, depth + 1);
    }
    return result;
  }
  return String(value);
}

// Só nome, mensagem sanitizada e código: stack trace fica fora do log
// estruturado (o Next já o imprime no servidor e o digest correlaciona).
export function serializeError(error: unknown): Record<string, unknown> {
  if (!(error instanceof Error)) return { name: "UnknownError", message: sanitizeText(String(error)) };
  const digest = (error as { digest?: unknown }).digest;
  const code = (error as { code?: unknown }).code;
  return {
    name: error.name,
    message: sanitizeText(error.message),
    ...(typeof digest === "string" ? { digest } : {}),
    ...(typeof code === "string" || typeof code === "number" ? { code } : {}),
  };
}

export type LogEntry = {
  ts: string;
  level: LogLevel;
  event: string;
  service: "expirion";
  env: string;
  [key: string]: unknown;
};

export function buildLogEntry(level: LogLevel, event: string, context: LogContext = {}): LogEntry {
  const { error, ...rest } = context;
  return {
    ts: new Date().toISOString(),
    level,
    event,
    service: "expirion",
    env: process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? "development",
    ...(sanitizeContext(rest) as Record<string, unknown>),
    ...(error !== undefined ? { error: serializeError(error) } : {}),
  };
}

function write(level: LogLevel, event: string, context: LogContext): LogEntry | null {
  if (levelOrder[level] < minimumLevel()) return null;
  const entry = buildLogEntry(level, event, context);
  const line = JSON.stringify(entry);
  if (level === "error" || level === "warn") console.error(line);
  else console.log(line);
  return entry;
}

// --- Sentry opcional (sem SDK) -------------------------------------------

type SentryTarget = { envelopeUrl: string; publicKey: string };

export function parseSentryDsn(dsn: string | undefined): SentryTarget | null {
  if (!dsn?.trim()) return null;
  try {
    const url = new URL(dsn.trim());
    const projectId = url.pathname.replace(/\//g, "");
    if (!url.username || !/^\d+$/.test(projectId)) return null;
    return {
      envelopeUrl: `${url.protocol}//${url.host}/api/${projectId}/envelope/`,
      publicKey: url.username,
    };
  } catch {
    return null;
  }
}

export async function reportToSentry(
  entry: LogEntry,
  dsn: string | undefined = process.env.SENTRY_DSN,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  const target = parseSentryDsn(dsn);
  if (!target) return false;
  const eventId = globalThis.crypto.randomUUID().replaceAll("-", "");
  const error = (entry.error ?? {}) as { name?: string; message?: string };
  const payload = {
    event_id: eventId,
    timestamp: entry.ts,
    platform: "node",
    level: "error",
    environment: entry.env,
    logger: "expirion",
    transaction: entry.event,
    message: { formatted: `${entry.event}: ${error.message ?? "erro sem mensagem"}` },
    exception: { values: [{ type: error.name ?? "Error", value: error.message ?? entry.event }] },
    tags: { event: entry.event },
    extra: entry,
  };
  const body = [
    JSON.stringify({ event_id: eventId, sent_at: new Date().toISOString() }),
    JSON.stringify({ type: "event", content_type: "application/json" }),
    JSON.stringify(payload),
  ].join("\n");
  try {
    const response = await fetchImpl(target.envelopeUrl, {
      method: "POST",
      signal: AbortSignal.timeout(2000),
      headers: {
        "Content-Type": "application/x-sentry-envelope",
        "X-Sentry-Auth":
          `Sentry sentry_version=7, sentry_client=expirion-logger/1.0, sentry_key=${target.publicKey}`,
      },
      body,
    });
    return response.ok;
  } catch {
    // Observabilidade nunca derruba a requisição nem mascara o erro original.
    return false;
  }
}

// info/warn são síncronos. error devolve uma Promise para o chamador poder
// aguardar a tentativa de envio ao Sentry antes de responder (em serverless,
// trabalho após a resposta pode ser congelado); quem não puder aguardar usa
// `void logger.error(...)` e fica só com o log JSON.
export const logger = {
  debug: (event: string, context: LogContext = {}) => { write("debug", event, context); },
  info: (event: string, context: LogContext = {}) => { write("info", event, context); },
  warn: (event: string, context: LogContext = {}) => { write("warn", event, context); },
  error: async (event: string, context: LogContext = {}): Promise<void> => {
    const entry = write("error", event, context);
    if (entry) await reportToSentry(entry);
  },
};
