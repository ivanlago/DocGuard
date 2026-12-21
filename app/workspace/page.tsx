import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { redirect, RedirectType } from "next/navigation";
import { ZodError } from "zod";
import { getDatabase } from "../../db/client";
import { findCommercialPlan, registrationPath } from "../../domain/commercial-plans";
import { defaultWorkspaceCountry, defaultWorkspaceTimezone, workspaceCountries, workspaceTimezoneGroups } from "../../domain/workspace-location";
import { createOrganization, listOrganizations } from "../../services/organizations";
import { can } from "../../domain/permissions";
import { passkeyOrigin } from "../../services/passkey-config";
import { logout, requireSession } from "./session";
import { enabledSocialProviders } from "../../services/social-login";
import { localeCurrency, localeNames, locales } from "../../i18n/locales";
import { preferredLocale } from "../../i18n/server";
import { workspaceCopyFor } from "../../i18n/workspace";
import { WorkspaceLanguageSwitcher } from "./language-switcher";

export const dynamic = "force-dynamic";

async function onboard(planId: string | undefined, formData: FormData) {
  "use server";
  const session = await requireSession(planId);
  let organization;
  try {
    organization = await createOrganization(getDatabase(), session.user.id, { ...Object.fromEntries(formData), plan: planId });
  } catch (error) {
    if (error instanceof ZodError) redirect(registrationPath("/workspace", planId, { nova: "1", error: "invalid" }));
    throw error;
  }
  redirect("/workspace/" + organization.id, RedirectType.replace);
}

export default async function Workspace({ searchParams }: { searchParams: Promise<{ error?: string; empresas?: string; nova?: string; plano?: string }> }) {
  const { error, empresas, nova, plano } = await searchParams;
  const plan = findCommercialPlan(plano);
  const user = (await requireSession(plan?.id)).user;
  const allOrganizations = await listOrganizations(getDatabase(), user.id);
  const organizations = allOrganizations.filter(({ role }) => can(role, "read"));
  if (organizations.length === 1 && empresas !== "1" && nova !== "1") {
    redirect("/workspace/" + organizations[0].id);
  }

  // Sem organização em contexto: cookie do seletor > pt-BR.
  const locale = await preferredLocale();
  const copy = workspaceCopyFor(locale);
  // Nomes de país no idioma da página (domain/ só guarda os códigos ISO).
  const countryNames = new Intl.DisplayNames(locale, { type: "region" });
  const collator = new Intl.Collator(locale);
  const countries = workspaceCountries
    .map(({ value }) => ({ value, label: countryNames.of(value) ?? value }))
    .sort((a, b) => collator.compare(a.label, b.label));
  const timezoneGroupLabel = (label: string) =>
    copy.home.timezoneGroups[label as keyof typeof copy.home.timezoneGroups] ?? label;

  const creating = nova === "1" || allOrganizations.length === 0;
  return <main className="wrap section"><div className="card access">
    <div className="workspace-actions">
      <WorkspaceLanguageSwitcher locale={locale} label={copy.languageLabel} />
      {enabledSocialProviders().length > 0 && <Link href="/conta">{copy.home.myAccount}</Link>}
      {passkeyOrigin() && <Link href="/passkeys">{copy.home.managePasskeys}</Link>}
    </div>
    {creating ? <>
      {organizations.length > 0 && <Link href="/workspace?empresas=1">{copy.home.backToCompanies}</Link>}
      <h1>{organizations.length ? copy.home.createAnotherTitle : copy.home.setupTitle}</h1>
      <p className="muted">{copy.home.setupIntro}</p>
      {error && <p role="alert">{copy.home.invalidError}</p>}
      {plan && <p className="access-plan">{copy.home.planPrefix} <strong>{plan.name}</strong> {copy.home.planSuffix}</p>}
      <form action={onboard.bind(null, plan?.id)} className="access-form">
        <label htmlFor="name">{copy.home.nameLabel}</label><input id="name" name="name" required minLength={2} maxLength={160} />
        <label htmlFor="country">{copy.home.countryLabel}</label><select id="country" name="country" required defaultValue={defaultWorkspaceCountry}>
          {countries.map(({value,label}) => <option value={value} key={value}>{label}</option>)}
        </select>
        <label htmlFor="timezone">{copy.home.timezoneLabel}</label><select id="timezone" name="timezone" required defaultValue={defaultWorkspaceTimezone} aria-describedby="timezone-help">
          {workspaceTimezoneGroups.filter(group => group.options.length > 0).map(group => <optgroup key={group.label} label={timezoneGroupLabel(group.label)}>
            {group.options.map(({value,label}) => <option value={value} key={value}>{value === "UTC" ? copy.home.utcLabel : label}</option>)}
          </optgroup>)}
        </select>
        <small className="muted" id="timezone-help">{copy.home.timezoneHelp}</small>
        {/* Moeda e idioma da organização começam coerentes com o idioma da
            página (pt-BR→BRL, en→USD, es→EUR), sem impedir a troca. */}
        <label htmlFor="currency">{copy.home.currencyLabel}</label><select id="currency" name="currency" defaultValue={localeCurrency[locale]}><option>BRL</option><option>USD</option><option>EUR</option></select>
        <label htmlFor="locale">{copy.home.localeLabel}</label><select id="locale" name="locale" defaultValue={locale}>
          {locales.map((option) => <option key={option} value={option} lang={option}>{localeNames[option]}</option>)}
        </select>
        <button className="button" type="submit">{copy.home.createDashboard} <ArrowRight size={17} aria-hidden="true" /></button>
      </form>
    </> : <>
      <h1>{copy.home.myCompanies}</h1>
      <p className="muted">{organizations.length ? copy.home.chooseCompany : copy.home.noCompanyAccess}</p>
      <div className="organization-choices">
        {organizations.map(({ id, name }) => <Link className="organization-choice" key={id} href={"/workspace/" + id}>
          <strong>{name}</strong><span>{copy.home.openDashboard} <ArrowRight size={16} /></span>
        </Link>)}
      </div>
      <div className="workspace-actions">
        <Link className="button" href="/workspace?nova=1"><Plus size={17} aria-hidden="true" /> {copy.home.createDashboard}</Link>
        <form action={logout}><button className="quiet-button" type="submit">{copy.home.signOut}</button></form>
      </div>
    </>}
    {creating && <form className="workspace-actions" action={logout}><button className="quiet-button" type="submit">{copy.home.signOut}</button></form>}
  </div></main>;
}
