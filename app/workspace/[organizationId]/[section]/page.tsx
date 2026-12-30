import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z, ZodError } from "zod";
import { getDatabase } from "../../../../db/client";
import { localDate } from "../../../../domain/document-status";
import { entityKinds, mutateWorkspace, readAudit, readCategories, readContracts, readDocumentNotices, readEntities, readInventory, readRequests, readResponsibleMembers, withWorkspace, WorkspaceInputError } from "../../../../services/workspace";
import { can, invitableRoles } from "../../../../domain/permissions";
import {
  changeMemberRole, createInvitation, InvitationError, listTeam, removeMember,
  resendInvitation, revokeInvitation, sendInvitationEmail, transferOwnership,
} from "../../../../services/invitations";
import { requireSession } from "../../session";
import { DataTable, EditPanel, Field, RecordAction } from "../fields";
import { type Section, sectionPermission, sections, Shell } from "../shell";
import { ProductModule, ProductModuleSetting } from "../product-module";
import { monitoringEnabled, readProductMonitoring } from "../../../../services/product-monitoring";
import { documentAlertDayOptions } from "../../../../services/document-notices";
import { BillingLimitError, readBillingOverview, snapshotOf } from "../../../../services/billing";
import { hasProviderSubscription } from "../../../../domain/billing";
import { fillCopy, getSectionsCopy } from "../../../../i18n/sections";
import { formatAppDate, formatAppNumber, preferredLocale } from "../../../../i18n/server";
import { commercialPlans, findCommercialPlan, formatPlanPrice, type BillingCurrency } from "../../../../domain/commercial-plans";
import { stripeConfigured } from "../../../../services/stripe-billing";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };
// Mensagens de equipe exibidas como alerta (textos em i18n/sections.ts).
const teamMessageAlerts = new Set([
  "convite-sem-email", "limite-membros", "somente-leitura", "already-member", "already-invited",
  "invalid-email", "invalid-role", "owner-protected", "last-owner", "self", "forbidden",
  "not-found", "accepted", "revoked",
]);

async function saveChanges(organizationId: string, section: Section, form: FormData) {
  "use server";
  const { user } = await requireSession();
  const path = "/workspace/" + organizationId;
  const page = path + "/" + section;
  let saved;
  try {
    const raw: Record<string, unknown> = Object.fromEntries(form);
    if (form.get("action") === "settings") raw.documentAlertDays = form.getAll("documentAlertDays");
    saved = await mutateWorkspace(getDatabase(), user.id, organizationId, raw);
  } catch (error) {
    if (error instanceof BillingLimitError) {
      redirect(page + "?resultado=" + (error.reason === "documents" ? "limite-documentos" : error.reason === "companies" ? "limite-empresas" : "somente-leitura"));
    }
    const duplicate = error instanceof Error && (error.cause as { code?: string } | undefined)?.code === "23505";
    if (error instanceof ZodError || error instanceof WorkspaceInputError || duplicate) {
      const target = z.uuid().safeParse(form.get("id"));
      const editing = target.success && !["archive", "complete"].includes(String(form.get("action")));
      redirect(page + "?resultado=erro" + (editing ? "&editar=" + target.data + "#editor" : ""));
    }
    throw error;
  }
  if (!saved) notFound();
  revalidatePath(path, "layout");
  redirect(page + "?resultado=salvo");
}

async function teamChanges(organizationId: string, form: FormData) {
  "use server";
  const { user } = await requireSession();
  const page = "/workspace/" + organizationId + "/configuracoes";
  const action = String(form.get("teamAction") ?? "");
  const db = getDatabase();
  const id = (name: string) => {
    const parsed = z.uuid().safeParse(form.get(name));
    if (!parsed.success) throw new InvitationError("not-found");
    return parsed.data;
  };
  let result: string;
  try {
    if (action === "invite" || action === "resend") {
      const created = action === "invite"
        ? await createInvitation(db, user.id, organizationId, { email: form.get("email"), role: form.get("role") })
        : await resendInvitation(db, user.id, organizationId, id("invitationId"));
      if (!created) notFound();
      const sent = await sendInvitationEmail(created, process.env, fetch, await preferredLocale());
      result = sent ? (action === "invite" ? "convidado" : "reenviado") : "convite-sem-email";
    } else if (action === "revoke") {
      if (!await revokeInvitation(db, user.id, organizationId, id("invitationId"))) notFound();
      result = "revogado";
    } else if (action === "role") {
      if (!await changeMemberRole(db, user.id, organizationId, id("userId"), form.get("role"))) notFound();
      result = "papel";
    } else if (action === "remove") {
      if (!await removeMember(db, user.id, organizationId, id("userId"))) notFound();
      result = "removido";
    } else if (action === "transfer") {
      if (!await transferOwnership(db, user.id, organizationId, id("userId"))) notFound();
      result = "transferido";
    } else {
      notFound();
    }
  } catch (error) {
    if (error instanceof BillingLimitError) {
      redirect(page + "?equipe=" + (error.reason === "members" ? "limite-membros" : "somente-leitura") + "#equipe");
    }
    if (error instanceof InvitationError) redirect(page + "?equipe=" + error.reason + "#equipe");
    throw error;
  }
  revalidatePath("/workspace/" + organizationId, "layout");
  redirect(page + "?equipe=" + result + "#equipe");
}

type Params = { organizationId: string; section: string };
type Search = { q?: string; status?: string; mes?: string; resultado?: string; editar?: string; produto?: string; lote?: string; assinatura?: string; equipe?: string };

export default async function OrganizationSection({ params, searchParams }: { params: Promise<Params>; searchParams: Promise<Search> }) {
  const [{ organizationId, section: slug }, search, { user }] = await Promise.all([params, searchParams, requireSession()]);
  if (!Object.hasOwn(sections, slug)) notFound();
  const section = slug as Section;
  const base = "/workspace/" + organizationId;
  const sectionUrl = base + "/" + section;
  const save = saveChanges.bind(null, organizationId, section);
  const team = teamChanges.bind(null, organizationId);
  const screen = await withWorkspace(getDatabase(), user.id, organizationId, "read", async (db, organization, role) => {
    if (!can(role, sectionPermission[section])) notFound();
    const locale = await preferredLocale(organization.locale);
    const t = getSectionsCopy(locale);
    const date = (value: string | null) => value ? formatAppDate(value, locale) : "—";
    const num = (value: number) => formatAppNumber(value, locale);
    const plural = (value: number, one: string, other: string) =>
      fillCopy(new Intl.PluralRules(locale).select(value) === "one" ? one : other, { count: num(value) });
    function editLink(id: string, label: string, anchor = "editor") {
      return <Link className="quiet-button" href={sectionUrl + "?editar=" + id + "#" + anchor} aria-label={fillCopy(t.common.editAria, { label })}>{t.common.edit}</Link>;
    }
    const canWrite = can(role, "write-content");
    const productsEnabled = await monitoringEnabled(db, organizationId);
    async function render() {
    switch (section) {
      case "produtos":
        if (!productsEnabled) notFound();
        return <ProductModule id={organizationId} data={await readProductMonitoring(db, organization)} search={search} timezone={organization.timezone} role={role} locale={locale} />;
      case "documentos":
      case "vencimentos": {
        const inventory = await readInventory(db, organization);
        const isDocuments = section === "documentos";
        const editing = isDocuments ? inventory.find(({ id, archivedAt }) => id === search.editar && !archivedAt) : undefined;
        const categories = isDocuments ? await readCategories(db, organizationId) : [];
        const members = isDocuments ? await readResponsibleMembers(db, organizationId) : [];
        const query = typeof search.q === "string" ? search.q.trim().slice(0, 100).toLocaleLowerCase(locale) : "";
        const available = isDocuments ? inventory : inventory.filter((row) => row.expiry && row.status !== "archived");
        const status = typeof search.status === "string" ? search.status : "";
        const filtered = available.filter((row) => {
          const matchesStatus = status === "" || status === row.status ||
            (status === "soon" && ["today", "upcoming"].includes(row.status)) ||
            (status === "pending" && ["review", "incomplete"].includes(row.status));
          return matchesStatus && (!query || [row.title, row.category, row.issuer, row.number].some((value) => value?.toLocaleLowerCase(locale).includes(query)));
        });
        return <>{isDocuments && canWrite && <EditPanel title={editing ? t.documents.editTitle : t.documents.newTitle} action="document" save={save} id={editing ? "editor" : "novo-documento"} button={t.documents.createButton} editing={editing?.id} back={sectionUrl}>
          <Field name="title" label={t.documents.nameLabel} value={editing?.title} />
          <Field name="categoryId" label={t.common.category}><select name="categoryId" defaultValue={editing?.categoryId ?? ""}><option value="">{t.documents.noCategory}</option>{categories.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}</select></Field>
          <Field name="issuer" label={t.documents.issuer} optional value={editing?.issuer ?? ""} /><Field name="number" label={t.documents.number} optional value={editing?.number ?? ""} />
          <Field name="issueDate" label={t.documents.issueDate} type="date" optional value={editing?.issueDate ?? ""} /><Field name="expiryDate" label={t.common.expiry} type="date" optional value={editing?.expiry ?? ""} />
          <Field name="responsibleId" label={t.documents.alertResponsible}><select name="responsibleId" defaultValue={editing?.responsibleId ?? ""}><option value="">{t.documents.noResponsible}</option>{members.map(({ id, name, email }) => <option key={id} value={id}>{name ?? email}</option>)}</select></Field>
          <small className="muted">{t.documents.metadataNote}</small>
        </EditPanel>}
        <section className="card panel"><div className="table-heading"><h2>{isDocuments ? t.documents.inventory : t.documents.deadlines}</h2>
          {!isDocuments && <Link href={base + "/calendario"}>{t.common.openCalendar}</Link>}</div>
          <form className="module-filters"><Field name="q" label={t.common.search} optional value={query} />
            <Field name="status" label={t.common.status}><select name="status" defaultValue={status}>
              <option value="">{t.documents.allStatuses}</option><option value="soon">{t.documents.soonFilter}</option><option value="pending">{t.documents.pendingFilter}</option>
              {Object.entries(t.documentStatus).map(([key, value]) => <option value={key} key={key}>{value}</option>)}
            </select></Field><button className="button" type="submit">{t.common.filter}</button></form>
          <DataTable headers={isDocuments && canWrite ? [t.common.document, t.common.category, t.common.expiry, t.common.status, t.common.actions] : [t.common.document, t.common.category, t.common.expiry, t.common.status]}
            rows={filtered.map((row) => ({ id: row.id, cells: [row.title, row.category ?? "—", date(row.expiry),
              <span key="status" className={"status " + row.status}>{t.documentStatus[row.status]}</span>,
              ...(isDocuments && canWrite ? [row.status !== "archived" ? <div key="actions" className="record-actions">{editLink(row.id, row.title)}<RecordAction save={save} action="archive" id={row.id} label={t.documents.archive} /></div> : "—"] : []),
            ] }))} empty={available.length ? t.documents.emptyFiltered : (isDocuments ? t.documents.emptyNone : t.documents.emptyNoExpiry)} />
        </section></>;
      }
      case "calendario": {
        const inventory = await readInventory(db, organization);
        const now = localDate(new Date(), organization.timezone);
        const month = typeof search.mes === "string" && /^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(search.mes) ? search.mes : now.slice(0, 7);
        const [year, number] = month.split("-").map(Number);
        const first = new Date(Date.UTC(year, number - 1, 1));
        const days = new Date(Date.UTC(year, number, 0)).getUTCDate();
        const relative = (offset: number) => new Date(Date.UTC(year, number - 1 + offset, 1)).toISOString().slice(0, 7);
        const deadlines = new Map<string, {id:string; title:string; href:string}[]>();
        for (const row of inventory) {
          if (row.expiry?.startsWith(month) && row.status !== "archived") deadlines.set(row.expiry, [...(deadlines.get(row.expiry) ?? []),
            {...row,href:base + "/vencimentos?q=" + encodeURIComponent(row.title)}]);
        }
        if (productsEnabled) {
          const {batches,products} = await readProductMonitoring(db,organization);
          const names = new Map(products.map(product => [product.id,product.name]));
          for (const batch of batches.filter(batch => !batch.closedAt && batch.expiryDate.startsWith(month))) {
            deadlines.set(batch.expiryDate,[...(deadlines.get(batch.expiryDate) ?? []),{
              id:batch.id,title:names.get(batch.productId)+" · "+batch.code,href:base+"/produtos?lote="+batch.id+"#lote",
            }]);
          }
        }
        return <section className="card panel"><div className="table-heading">
          <h2 className="calendar-title">{new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(first)}</h2>
          <div className="calendar-navigation"><Link href={"?mes=" + relative(-1)}>{t.calendar.previousMonth}</Link><Link href={"?mes=" + relative(1)}>{t.calendar.nextMonth}</Link></div>
        </div><div className="table-scroll"><div className="document-calendar">
          {Array.from({ length: 7 }, (_, day) => new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" })
            .format(new Date(Date.UTC(2023, 0, 1 + day))).replace(/\.$/, ""))
            .map((day, index) => <strong className="calendar-weekday" key={index}>{day}</strong>)}
          {Array.from({ length: first.getUTCDay() }, (_, index) => <span key={"blank-" + index} />)}
          {Array.from({ length: days }, (_, index) => {
            const day = month + "-" + String(index + 1).padStart(2, "0");
            return <div className="calendar-day" key={day} data-today={day === now || undefined}><time dateTime={day}>{num(index + 1)}</time>
              {deadlines.get(day)?.map((row) => <Link href={row.href} key={row.id}>{row.title}</Link>)}</div>;
          })}
        </div></div>{deadlines.size === 0 && <p className="muted calendar-empty">{t.calendar.empty}</p>}</section>;
      }
      case "entidades": {
        const rows = await readEntities(db, organizationId);
        const editing = rows.find(({ id }) => id === search.editar);
        return <>{canWrite && <EditPanel title={editing ? t.entities.editTitle : t.entities.newTitle} action="entity" save={save} editing={editing?.id} back={sectionUrl} button={t.common.save}><Field name="name" label={t.common.name} value={editing?.name} />
          <Field name="kind" label={t.entities.kind}><select name="kind" defaultValue={editing?.kind}>{entityKinds.map((type) => <option key={type} value={type}>{t.entityKinds[type]}</option>)}</select></Field>
        </EditPanel>}<section className="card panel"><h2>{t.entities.heading}</h2><DataTable headers={canWrite ? [t.common.name, t.entities.kind, t.common.actions] : [t.common.name, t.entities.kind]} empty={t.entities.empty}
          rows={rows.map(({ id, name, kind }) => ({ id, cells: [name, (t.entityKinds as Record<string, string>)[kind] ?? kind, ...(canWrite ? [editLink(id, name)] : [])] }))} /></section></>;
      }
      case "solicitacoes": {
        const rows = await readRequests(db, organizationId);
        const editing = rows.find(({ id, completedAt }) => id === search.editar && !completedAt);
        return <>{canWrite && <EditPanel title={editing ? t.requests.editTitle : t.requests.newTitle} action="request" save={save} editing={editing?.id} back={sectionUrl} button={t.common.save}>
          <Field name="title" label={t.requests.requestedDocument} value={editing?.title} /><Field name="recipient" label={t.common.responsible} value={editing?.recipient} /><Field name="dueDate" label={t.requests.dueDate} type="date" value={editing?.dueDate} />
          <small className="muted">{t.requests.internalNote}</small>
        </EditPanel>}<section className="card panel"><h2>{t.requests.heading}</h2><DataTable headers={canWrite ? [t.common.document, t.common.responsible, t.requests.dueDate, t.common.status, t.common.actions] : [t.common.document, t.common.responsible, t.requests.dueDate, t.common.status]} empty={t.requests.empty}
          rows={rows.map(({ id, title, recipient, dueDate, completedAt }) => ({ id, cells: [title, recipient, date(dueDate),
            completedAt ? t.common.completed : t.common.pending, ...(canWrite ? [completedAt ? "—" : <div key="actions" className="record-actions">{editLink(id, title)}<RecordAction save={save} action="complete" id={id} label={t.requests.complete} /></div>] : [])] }))} /></section></>;
      }
      case "contratos": {
        const rows = await readContracts(db, organizationId);
        const editing = rows.find(({ id }) => id === search.editar);
        return <>{canWrite && <EditPanel title={editing ? t.contracts.editTitle : t.contracts.newTitle} action="contract" save={save} editing={editing?.id} back={sectionUrl} button={t.common.save}><Field name="title" label={t.contracts.title} value={editing?.title} /><Field name="counterparty" label={t.contracts.counterparty} value={editing?.counterparty} />
          <Field name="startDate" label={t.contracts.start} type="date" optional value={editing?.startDate ?? ""} /><Field name="endDate" label={t.contracts.end} type="date" optional value={editing?.endDate ?? ""} />
          <Field name="noticeDays" label={t.contracts.noticeDaysLabel} type="number" value={editing?.noticeDays ?? 30} />
        </EditPanel>}<section className="card panel"><h2>{t.contracts.heading}</h2><DataTable headers={canWrite ? [t.contracts.title, t.contracts.counterparty, t.contracts.start, t.contracts.end, t.contracts.noticePeriod, t.common.actions] : [t.contracts.title, t.contracts.counterparty, t.contracts.start, t.contracts.end, t.contracts.noticePeriod]} empty={t.contracts.empty}
          rows={rows.map(({ id, title, counterparty, startDate, endDate, noticeDays }) => ({ id, cells: [title, counterparty, date(startDate), date(endDate), plural(noticeDays, t.common.daysOne, t.common.daysOther), ...(canWrite ? [editLink(id, title)] : [])] }))} /></section></>;
      }
      case "relatorios": {
        const inventory = await readInventory(db, organization);
        return <section className="card panel"><div className="table-heading"><h2>{t.reports.heading}</h2><a href={base + "/relatorios/exportar"}>{t.reports.downloadCsv}</a></div>
          <DataTable headers={[t.common.status, t.reports.documentsColumn]} empty={t.documents.emptyNone}
            rows={Object.entries(t.documentStatus).map(([id, label]) => ({ id, cells: [label, num(inventory.filter(({ status }) => id === status).length)] }))} />
        </section>;
      }
      case "auditoria": {
        const rows = await readAudit(db, organizationId);
        const formatter = new Intl.DateTimeFormat(locale, { dateStyle: "short", timeStyle: "short", timeZone: organization.timezone });
        return <section className="card panel"><h2>{t.audit.heading}</h2><DataTable headers={[t.audit.action, t.audit.dateTime, t.audit.userId]} empty={t.audit.empty}
          rows={rows.map(({ id, date, action, actor }) => ({ id, cells: [(t.audit.actions as Record<string, string>)[action] ?? action, formatter.format(date), actor] }))} /></section>;
      }
      case "configuracoes": {
        const rows = await readCategories(db, organizationId);
        const notices = await readDocumentNotices(db, organizationId);
        const editing = rows.find(({ id }) => id === search.editar);
        const formatter = new Intl.DateTimeFormat(locale, { dateStyle: "short", timeStyle: "short", timeZone: organization.timezone });
        const mailLabels: Record<string, string> = t.settings.mailState;
        const thresholdLabel = (threshold: number) => threshold < 0 ? t.settings.thresholdExpired : threshold === 0 ? t.settings.thresholdOnExpiry : plural(threshold, t.common.daysBeforeOne, t.common.daysBeforeOther);
        const billing = await readBillingOverview(db, organizationId);
        const billingCurrency = (["BRL", "USD", "EUR"].includes(organization.currency) ? organization.currency : "BRL") as BillingCurrency;
        const currentPlan = billing.subscription ? findCommercialPlan(billing.subscription.plan) : undefined;
        const billingDate = (value: Date | null | undefined) => value ? formatter.format(value) : "—";
        const alreadySubscribed = hasProviderSubscription(billing.subscription
          ? { ...snapshotOf(billing.subscription)!, providerSubscriptionId: billing.subscription.providerSubscriptionId }
          : null);
        const billingPanel = async () => <section className="card panel" id="assinatura"><h2>{t.billing.heading}</h2>
          {search.assinatura === "sucesso" && <p role="status">{t.billing.success}</p>}
          {search.assinatura === "cancelado" && <p role="status">{t.billing.checkoutCanceled}</p>}
          {search.assinatura === "indisponivel" && <p role="alert">{t.billing.unavailable}</p>}
          {search.assinatura === "ja-assinante" && <p role="status">{t.billing.alreadySubscribed}</p>}
          {billing.subscription ? <>
            <p>{fillCopy(t.billing.planLine, { plan: currentPlan?.name ?? "", price: formatPlanPrice(billing.subscription.plan, billingCurrency, locale), perMonth: t.billing.perMonth, status: t.subscriptionStatus[billing.subscription.status] })}</p>
            {billing.subscription.status === "trialing" && <p className="muted">{fillCopy(t.billing.trial, { date: billingDate(billing.subscription.trialEndsAt) })}</p>}
            {billing.access === "grace" && <p role="alert">{t.billing.grace}</p>}
            {billing.access === "readonly" && <p role="alert">{t.billing.readOnly}</p>}
            {billing.subscription.currentPeriodEnd && billing.subscription.status !== "trialing" && <p className="muted">{fillCopy(t.billing.currentPeriod, { date: billingDate(billing.subscription.currentPeriodEnd), cancel: billing.subscription.cancelAt ? t.billing.cancelScheduled : "" })}</p>}
          </> : <p className="muted">{t.billing.legacy}</p>}
          {billing.limits
            ? <p className="muted">{fillCopy(t.billing.usageWithLimits, {
                documents: num(billing.usage.documents), documentLimit: num(billing.limits.documents),
                members: num(billing.usage.members), memberLimit: num(billing.limits.members),
                companies: num(billing.usage.companies), companyLimit: num(billing.limits.companies),
                pending: billing.usage.pendingInvitations > 0
                  ? plural(billing.usage.pendingInvitations, t.billing.pendingInvitationsOne, t.billing.pendingInvitationsOther) : "",
              })}</p>
            : <p className="muted">{fillCopy(t.billing.usage, {
                documents: num(billing.usage.documents), members: num(billing.usage.members),
                companies: num(billing.usage.companies),
              })}</p>}
          {!can(role, "billing")
            ? <p className="muted">{t.billing.ownerOnly}</p>
            : stripeConfigured() ? <div className="record-actions">
            {!alreadySubscribed && commercialPlans.map((plan) => <form key={plan.id} action="/api/billing/checkout" method="post">
              <input type="hidden" name="organizationId" value={organizationId} />
              <input type="hidden" name="plan" value={plan.id} />
              <button className="button" type="submit">{fillCopy(t.billing.subscribe, { plan: plan.name })}</button>
            </form>)}
            {billing.subscription?.providerCustomerId && <form action="/api/billing/portal" method="post">
              <input type="hidden" name="organizationId" value={organizationId} />
              <button className="quiet-button" type="submit">{t.billing.manage}</button>
            </form>}
          </div> : <p className="muted">{t.billing.unavailable}</p>}
          <small className="muted">{t.billing.stripeNote}</small>
        </section>;
        const preservedAlerts = <>{organization.documentAlertsEnabled && <input type="hidden" name="documentAlertsEnabled" value="on" />}
          {organization.documentAlertDays.map((day) => <input key={day} type="hidden" name="documentAlertDays" value={day} />)}</>;
        const teamData = await listTeam(db, organizationId);
        const teamMessage = search.equipe && Object.hasOwn(t.team.messages, search.equipe)
          ? { text: (t.team.messages as Record<string, string>)[search.equipe], alert: teamMessageAlerts.has(search.equipe) }
          : undefined;
        const transferable = teamData.members.filter((member) =>
          member.id !== user.id && invitableRoles.includes(member.role as typeof invitableRoles[number]));
        const teamPanel = <section className="card panel" id="equipe"><h2>{t.team.heading}</h2>
          {teamMessage && <p role={teamMessage.alert ? "alert" : "status"}>{teamMessage.text}</p>}
          <p className="muted">{t.team.rolesNote}</p>
          <h3>{t.team.members}</h3>
          <div className="table-scroll"><table><thead><tr><th scope="col">{t.team.person}</th><th scope="col">{t.common.role}</th><th scope="col">{t.common.actions}</th></tr></thead>
            <tbody>{teamData.members.map((member) => {
              const manageable = member.id !== user.id && member.role !== "owner";
              return <tr key={member.id}>
                <th scope="row">{member.name ?? member.email}{member.name && <><br /><small className="muted">{member.email}</small></>}{member.id === user.id && <small className="muted"> {t.team.you}</small>}</th>
                <td>{manageable
                  ? <form action={team} className="record-actions">
                      <input type="hidden" name="teamAction" value="role" />
                      <input type="hidden" name="userId" value={member.id} />
                      <label className="sr-only" htmlFor={"papel-" + member.id}>{fillCopy(t.team.roleOf, { name: member.name ?? member.email })}</label>
                      <select id={"papel-" + member.id} name="role" defaultValue={member.role}>
                        {invitableRoles.map((option) => <option key={option} value={option}>{t.roles[option]}</option>)}
                      </select>
                      <button className="quiet-button" type="submit">{t.team.saveRole}</button>
                    </form>
                  : t.roles[member.role]}</td>
                <td>{manageable
                  ? <form action={team}>
                      <input type="hidden" name="teamAction" value="remove" />
                      <input type="hidden" name="userId" value={member.id} />
                      <button className="quiet-button" type="submit">{t.team.remove}</button>
                    </form>
                  : "—"}</td>
              </tr>;
            })}</tbody></table></div>
          <h3>{t.team.inviteHeading}</h3>
          <form action={team} className="module-form">
            <input type="hidden" name="teamAction" value="invite" />
            <div className="module-fields">
              <Field name="email" label={t.team.inviteEmail} type="email" />
              <Field name="role" label={t.common.role}><select name="role" defaultValue="editor">
                {invitableRoles.map((option) => <option key={option} value={option}>{t.roles[option]}</option>)}
              </select></Field>
            </div>
            <ul className="muted">{invitableRoles.map((option) =>
              <li key={option}><strong>{t.roles[option]}:</strong> {t.roleDescriptions[option]}</li>)}</ul>
            <small className="muted">{t.team.inviteNote}</small>
            <div className="record-actions"><button className="button" type="submit">{t.team.sendInvite}</button></div>
          </form>
          <h3>{t.team.pendingInvitations}</h3>
          {teamData.invitations.length
            ? <div className="table-scroll"><table><thead><tr><th scope="col">{t.common.email}</th><th scope="col">{t.common.role}</th><th scope="col">{t.common.status}</th><th scope="col">{t.team.expiresAt}</th><th scope="col">{t.common.actions}</th></tr></thead>
              <tbody>{teamData.invitations.map((invitation) => <tr key={invitation.id}>
                <th scope="row">{invitation.email}</th>
                <td>{t.roles[invitation.role]}</td>
                <td>{invitation.status === "expired" ? t.team.invitationExpired : t.common.pending}</td>
                <td>{formatter.format(invitation.expiresAt)}</td>
                <td><div className="record-actions">
                  <form action={team}>
                    <input type="hidden" name="teamAction" value="resend" />
                    <input type="hidden" name="invitationId" value={invitation.id} />
                    <button className="quiet-button" type="submit">{t.team.resend}</button>
                  </form>
                  <form action={team}>
                    <input type="hidden" name="teamAction" value="revoke" />
                    <input type="hidden" name="invitationId" value={invitation.id} />
                    <button className="quiet-button" type="submit">{t.team.revoke}</button>
                  </form>
                </div></td>
              </tr>)}</tbody></table></div>
            : <p className="muted">{t.team.noPendingInvitations}</p>}
          {can(role, "organization-owner") && transferable.length > 0 && <>
            <h3>{t.team.transferHeading}</h3>
            <p className="muted">{t.team.transferNote}</p>
            <form action={team} className="module-form">
              <input type="hidden" name="teamAction" value="transfer" />
              <div className="module-fields">
                <Field name="userId" label={t.team.newOwner}><select name="userId" required defaultValue="">
                  <option value="" disabled>{t.team.chooseMember}</option>
                  {transferable.map((member) => <option key={member.id} value={member.id}>{member.name ?? member.email} ({t.roles[member.role]})</option>)}
                </select></Field>
              </div>
              <div className="record-actions"><button className="quiet-button" type="submit">{t.team.transferHeading}</button></div>
            </form>
          </>}
        </section>;
        return <><ProductModuleSetting id={organizationId} enabled={productsEnabled} locale={locale} /><EditPanel title={t.settings.preferences} action="settings" save={save} id="preferencias" button={t.common.save}>
          <Field name="name" label={t.common.name} value={organization.name} />
          <Field name="expiryWindow" label={t.settings.expiryWindow} type="number" value={organization.expiryWindow} />
          {preservedAlerts}
        </EditPanel><EditPanel title={t.settings.alertsTitle} action="settings" save={save} id="alertas-documentos" button={t.common.save}>
          <input type="hidden" name="name" value={organization.name} />
          <input type="hidden" name="expiryWindow" value={organization.expiryWindow} />
          <label className="check-field"><input name="documentAlertsEnabled" type="checkbox" defaultChecked={organization.documentAlertsEnabled} /> {t.settings.alertsEnabled}</label>
          {documentAlertDayOptions.map((day) => <label className="check-field" key={day}><input name="documentAlertDays" type="checkbox" value={day} defaultChecked={organization.documentAlertDays.includes(day)} /> {day === 0 ? t.settings.alertOnExpiryDay : plural(day, t.common.daysBeforeOne, t.common.daysBeforeOther)}</label>)}
          <small className="muted">{t.settings.alertsNote}</small>
        </EditPanel><section className="card panel"><h2>{t.settings.historyHeading}</h2>
          <DataTable headers={[t.common.document, t.common.expiry, t.settings.thresholdColumn, t.common.email, t.settings.recordedAt]} empty={t.settings.historyEmpty}
            rows={notices.map((notice) => ({ id: notice.id, cells: [notice.title, date(notice.expiryDate),
              thresholdLabel(notice.threshold), notice.mailState ? mailLabels[notice.mailState] : "—",
              formatter.format(notice.createdAt)] }))} />
        </section>{await billingPanel()}{teamPanel}<EditPanel title={editing ? t.settings.categoryEdit : t.settings.categoryNew} action="category" save={save} editing={editing?.id} back={sectionUrl} button={t.common.save}>
          <Field name="name" label={t.settings.categoryName} value={editing?.name} /><label className="check-field"><input name="requiresExpiry" type="checkbox" defaultChecked={editing?.requiresExpiry} /> {t.settings.requiresExpiry}</label>
        </EditPanel><section className="card panel"><h2>{t.settings.categoriesHeading}</h2><DataTable headers={[t.common.category, t.settings.expiryRequired, t.common.actions]} empty={t.settings.categoriesEmpty}
          rows={rows.map(({ id, name, requiresExpiry }) => ({ id, cells: [name, requiresExpiry ? t.common.yes : t.common.no, editLink(id, name)] }))} /></section></>;
      }
    }
    }
    return { organization, role, productsEnabled, locale, content: await render() };
  });
  if (!screen) notFound();
  const t = getSectionsCopy(screen.locale);
  return <Shell organization={screen.organization} section={section} role={screen.role} productsEnabled={screen.productsEnabled}>{search.resultado === "limite-documentos" && <p className="card panel" role="alert">{t.result.documentLimit}</p>}{search.resultado === "limite-empresas" && <p className="card panel" role="alert">{t.result.companyLimit}</p>}{search.resultado === "somente-leitura" && <p className="card panel" role="alert">{t.result.readOnly}</p>}{search.resultado === "erro" && <p className="card panel" role="alert">{section === "produtos" ? t.product.error : t.result.error}</p>}{search.resultado === "salvo" && <p className="card panel" role="status">{t.product.saved}</p>}{screen.content}</Shell>;
}
