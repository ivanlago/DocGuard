import { and, desc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getDatabase } from "../../db/client";
import { passkeyCredentials } from "../../db/schema";
import { getAuthCopy } from "../../i18n/auth";
import { preferredLocale } from "../../i18n/server";
import { passkeyOrigin } from "../../services/passkey-config";
import { formatCopy } from "../public/landing-copy";
import { requireSession } from "../workspace/session";
import { PasskeyButton } from "./passkey-button";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const locale = await preferredLocale();
  return { title: getAuthCopy(locale).passkeys.metaTitle, robots: { index: false, follow: false } };
}

async function remove(form: FormData) {
  "use server";
  if (!passkeyOrigin()) notFound();
  const { user } = await requireSession();
  const id = form.get("id");
  if (typeof id === "string" && id.length <= 2048) {
    await getDatabase().delete(passkeyCredentials).where(and(
      eq(passkeyCredentials.id, id), eq(passkeyCredentials.userId, user.id),
    ));
  }
  redirect("/passkeys");
}

export default async function Passkeys({ searchParams }: { searchParams: Promise<{ criada?: string }> }) {
  if (!passkeyOrigin()) notFound();
  const [{ user }, { criada }, locale] = await Promise.all([requireSession(), searchParams, preferredLocale()]);
  const copy = getAuthCopy(locale);
  const keys = await getDatabase().select({ id: passkeyCredentials.id, createdAt: passkeyCredentials.createdAt })
    .from(passkeyCredentials).where(eq(passkeyCredentials.userId, user.id)).orderBy(desc(passkeyCredentials.createdAt));
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" });
  return <main className="wrap section"><div className="card access">
    <Link href="/workspace">← {copy.common.backToExpirion}</Link>
    <h1>{copy.passkeys.title}</h1>
    <p>{copy.passkeys.subtitle}</p>
    {criada === "1" && <p role="status">{copy.passkeys.created}</p>}
    <PasskeyButton registration labels={copy.passkeys.button} />
    <section className="mfa-step">
      <h2>{copy.passkeys.yourPasskeys}</h2>
      {keys.length === 0 ? <p>{copy.passkeys.none}</p> : <ul>{keys.map((key) => <li key={key.id}>
        <form action={remove} className="workspace-actions">
          <input type="hidden" name="id" value={key.id} />
          <span>{formatCopy(copy.passkeys.addedOn, { date: date.format(key.createdAt) })}</span>
          <button className="quiet-button" type="submit">{copy.passkeys.remove}</button>
        </form>
      </li>)}</ul>}
      <p>{copy.passkeys.alsoEmail}</p>
    </section>
  </div></main>;
}
