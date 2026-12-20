import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z, ZodError } from "zod";
import { getDatabase } from "../../../../db/client";
import { localDate } from "../../../../domain/document-status";
import { documentLabels, entityKinds, mutateWorkspace, readAudit, readCategories, readContracts, readDocumentNotices, readEntities, readInventory, readRequests, readResponsibleMembers, withWorkspace, WorkspaceInputError } from "../../../../services/workspace";
import { can, invitableRoles, roleDescriptions, roleLabels } from "../../../../domain/permissions";
import {
  changeMemberRole, createInvitation, InvitationError, listTeam, removeMember,
  resendInvitation, revokeInvitation, sendInvitationEmail, transferOwnership,
} from "../../../../services/invitations";
import { requireSession } from "../../session";
import { civilDate, DataTable, EditPanel, Field, RecordAction } from "../fields";
import { type Section, sectionPermission, sections, Shell } from "../shell";
import { ProductModule, ProductModuleSetting } from "../product-module";
import { monitoringEnabled, readProductMonitoring } from "../../../../services/product-monitoring";
import { productCopy } from "../../../../domain/product-monitoring-copy";
import { documentAlertDayOptions } from "../../../../services/document-notices";
import { BillingLimitError, readBillingOverview, snapshotOf } from "../../../../services/billing";
import { hasProviderSubscription, subscriptionStatusLabels } from "../../../../domain/billing";
import { commercialPlans, findCommercialPlan, formatPlanPrice, type BillingCurrency } from "../../../../domain/commercial-plans";
import { stripeConfigured } from "../../../../services/stripe-billing";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };
const labels: Record<string, string> = {
  document: "Documento cadastrado", archive: "Documento arquivado", entity: "Entidade cadastrada",
  request: "Solicitação registrada", complete: "Solicitação concluída", contract: "Contrato cadastrado",
  category: "Categoria cadastrada", settings: "Configurações atualizadas",
  "document.updated": "Documento editado", "entity.updated": "Entidade editada",
  "request.updated": "Solicitação editada", "contract.updated": "Contrato editado", "category.updated": "Categoria editada",
  "team.invitation.created": "Convite de equipe criado", "team.invitation.resent": "Convite de equipe reenviado",
  "team.invitation.revoked": "Convite de equipe revogado", "team.invitation.accepted": "Convite de equipe aceito",
  "team.member.role-changed": "Papel de membro alterado", "team.member.removed": "Membro removido",
  "team.ownership.transferred": "Propriedade transferida",
};

const teamMessages: Record<string, { text: string; alert?: boolean }> = {
  convidado: { text: "Convite enviado. O link expira em 7 dias e só funciona para o e-mail convidado." },
  reenviado: { text: "Convite reenviado com um novo link; o link anterior não funciona mais." },
  "convite-sem-email": { text: "Convite criado, mas o e-mail não pôde ser enviado agora. Use Reenviar para tentar de novo.", alert: true },
  revogado: { text: "Convite revogado. O link não funciona mais." },
  papel: { text: "Papel do membro atualizado." },
  removido: { text: "Membro removido. O acesso foi revogado na hora; o histórico foi mantido." },
  transferido: { text: "Propriedade transferida. Você continua como administrador; a cobrança passa ao novo proprietário." },
  "limite-membros": { text: "Limite de membros do plano atingido (membros + convites pendentes). Faça upgrade em Assinatura, abaixo, para convidar mais pessoas.", alert: true },
  "somente-leitura": { text: "Acesso somente leitura no momento. Regularize a assinatura para convidar novos membros.", alert: true },
  "already-member": { text: "Esse e-mail já é membro da empresa.", alert: true },
  "already-invited": { text: "Já existe um convite pendente para esse e-mail. Use Reenviar na lista abaixo.", alert: true },
  "invalid-email": { text: "Informe um e-mail válido para o convite.", alert: true },
  "invalid-role": { text: "Escolha um papel válido. Proprietário só muda por transferência.", alert: true },
  "owner-protected": { text: "Administrador não altera nem remove o proprietário.", alert: true },
  "last-owner": { text: "A empresa nunca fica sem proprietário. Transfira a propriedade antes.", alert: true },
  self: { text: "Você não pode alterar o próprio papel nem se remover. Para sair da propriedade, transfira-a antes.", alert: true },
  forbidden: { text: "Seu papel não permite gerenciar a equipe.", alert: true },
  "not-found": { text: "Registro não encontrado. Atualize a página e tente de novo.", alert: true },
  accepted: { text: "Esse convite já foi aceito.", alert: true },
  revoked: { text: "Esse convite já foi revogado.", alert: true },
};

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
      redirect(page + "?resultado=" + (error.reason === "documents" ? "limite-documentos" : "somente-leitura"));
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
      const sent = await sendInvitationEmail(created);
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
  function editLink(id: string, label: string, anchor = "editor") {
    return <Link className="quiet-button" href={sectionUrl + "?editar=" + id + "#" + anchor} aria-label={"Editar " + label}>Editar</Link>;
  }
  const save = saveChanges.bind(null, organizationId, section);
  const team = teamChanges.bind(null, organizationId);
  const screen = await withWorkspace(getDatabase(), user.id, organizationId, "read", async (db, organization, role) => {
    if (!can(role, sectionPermission[section])) notFound();
    const canWrite = can(role, "write-content");
    const productsEnabled = await monitoringEnabled(db, organizationId);
    async function render() {
    switch (section) {
      case "produtos":
        if (!productsEnabled) notFound();
        return <ProductModule id={organizationId} data={await readProductMonitoring(db, organization)} search={search} timezone={organization.timezone} role={role} />;
      case "documentos":
      case "vencimentos": {
        const inventory = await readInventory(db, organization);
        const isDocuments = section === "documentos";
        const editing = isDocuments ? inventory.find(({ id, archivedAt }) => id === search.editar && !archivedAt) : undefined;
        const categories = isDocuments ? await readCategories(db, organizationId) : [];
        const members = isDocuments ? await readResponsibleMembers(db, organizationId) : [];
        const query = typeof search.q === "string" ? search.q.trim().slice(0, 100).toLocaleLowerCase("pt-BR") : "";
        const available = isDocuments ? inventory : inventory.filter((row) => row.expiry && row.status !== "archived");
        const status = typeof search.status === "string" ? search.status : "";
        const filtered = available.filter((row) => {
          const matchesStatus = status === "" || status === row.status ||
            (status === "soon" && ["today", "upcoming"].includes(row.status)) ||
            (status === "pending" && ["review", "incomplete"].includes(row.status));
          return matchesStatus && (!query || [row.title, row.category, row.issuer, row.number].some((value) => value?.toLocaleLowerCase("pt-BR").includes(query)));
        });
        return <>{isDocuments && canWrite && <EditPanel title={editing ? "Editar documento" : "Novo documento"} action="document" save={save} id={editing ? "editor" : "novo-documento"} button="Cadastrar documento" editing={editing?.id} back={sectionUrl}>
          <Field name="title" label="Nome do documento" value={editing?.title} />
          <Field name="categoryId" label="Categoria"><select name="categoryId" defaultValue={editing?.categoryId ?? ""}><option value="">Sem categoria</option>{categories.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}</select></Field>
          <Field name="issuer" label="Emissor" optional value={editing?.issuer ?? ""} /><Field name="number" label="Número" optional value={editing?.number ?? ""} />
          <Field name="issueDate" label="Emissão" type="date" optional value={editing?.issueDate ?? ""} /><Field name="expiryDate" label="Validade" type="date" optional value={editing?.expiry ?? ""} />
          <Field name="responsibleId" label="Responsável pelos alertas"><select name="responsibleId" defaultValue={editing?.responsibleId ?? ""}><option value="">Sem responsável (proprietário ou administrador)</option>{members.map(({ id, name, email }) => <option key={id} value={id}>{name ?? email}</option>)}</select></Field>
          <small className="muted">Cadastro de metadados. O envio de arquivos será habilitado com o armazenamento seguro.</small>
        </EditPanel>}
        <section className="card panel"><div className="table-heading"><h2>{isDocuments ? "Inventário" : "Prazos dos documentos"}</h2>
          {!isDocuments && <Link href={base + "/calendario"}>Abrir calendário</Link>}</div>
          <form className="module-filters"><Field name="q" label="Buscar" optional value={query} />
            <Field name="status" label="Situação"><select name="status" defaultValue={status}>
              <option value="">Todas</option><option value="soon">Vence hoje ou a vencer</option><option value="pending">Pendentes</option>
              {Object.entries(documentLabels).map(([key, value]) => <option value={key} key={key}>{value}</option>)}
            </select></Field><button className="button" type="submit">Filtrar</button></form>
          <DataTable headers={isDocuments && canWrite ? ["Documento", "Categoria", "Validade", "Situação", "Ações"] : ["Documento", "Categoria", "Validade", "Situação"]}
            rows={filtered.map((row) => ({ id: row.id, cells: [row.title, row.category ?? "—", civilDate(row.expiry),
              <span key="status" className={"status " + row.status}>{documentLabels[row.status]}</span>,
              ...(isDocuments && canWrite ? [row.status !== "archived" ? <div key="actions" className="record-actions">{editLink(row.id, row.title)}<RecordAction save={save} action="archive" id={row.id} label="Arquivar" /></div> : "—"] : []),
            ] }))} empty={available.length ? "Nenhum documento corresponde aos filtros." : (isDocuments ? "Nenhum documento cadastrado." : "Nenhum documento com validade cadastrada.")} />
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
          <h2 className="calendar-title">{new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" }).format(first)}</h2>
          <div className="calendar-navigation"><Link href={"?mes=" + relative(-1)}>Mês anterior</Link><Link href={"?mes=" + relative(1)}>Próximo mês</Link></div>
        </div><div className="table-scroll"><div className="document-calendar">
          {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((day) => <strong className="calendar-weekday" key={day}>{day}</strong>)}
          {Array.from({ length: first.getUTCDay() }, (_, index) => <span key={"blank-" + index} />)}
          {Array.from({ length: days }, (_, index) => {
            const day = month + "-" + String(index + 1).padStart(2, "0");
            return <div className="calendar-day" key={day} data-today={day === now || undefined}><time dateTime={day}>{index + 1}</time>
              {deadlines.get(day)?.map((row) => <Link href={row.href} key={row.id}>{row.title}</Link>)}</div>;
          })}
        </div></div>{deadlines.size === 0 && <p className="muted calendar-empty">Nenhum vencimento neste mês.</p>}</section>;
      }
      case "entidades": {
        const rows = await readEntities(db, organizationId);
        const editing = rows.find(({ id }) => id === search.editar);
        return <>{canWrite && <EditPanel title={editing ? "Editar entidade" : "Nova entidade"} action="entity" save={save} editing={editing?.id} back={sectionUrl}><Field name="name" label="Nome" value={editing?.name} />
          <Field name="kind" label="Tipo"><select name="kind" defaultValue={editing?.kind}>{entityKinds.map((type) => <option key={type}>{type}</option>)}</select></Field>
        </EditPanel>}<section className="card panel"><h2>Entidades cadastradas</h2><DataTable headers={canWrite ? ["Nome", "Tipo", "Ações"] : ["Nome", "Tipo"]} empty="Nenhuma entidade cadastrada."
          rows={rows.map(({ id, name, kind }) => ({ id, cells: [name, kind, ...(canWrite ? [editLink(id, name)] : [])] }))} /></section></>;
      }
      case "solicitacoes": {
        const rows = await readRequests(db, organizationId);
        const editing = rows.find(({ id, completedAt }) => id === search.editar && !completedAt);
        return <>{canWrite && <EditPanel title={editing ? "Editar solicitação" : "Registrar solicitação interna"} action="request" save={save} editing={editing?.id} back={sectionUrl}>
          <Field name="title" label="Documento solicitado" value={editing?.title} /><Field name="recipient" label="Responsável" value={editing?.recipient} /><Field name="dueDate" label="Prazo" type="date" value={editing?.dueDate} />
          <small className="muted">Registro interno para acompanhamento manual.</small>
        </EditPanel>}<section className="card panel"><h2>Solicitações</h2><DataTable headers={canWrite ? ["Documento", "Responsável", "Prazo", "Situação", "Ações"] : ["Documento", "Responsável", "Prazo", "Situação"]} empty="Nenhuma solicitação registrada."
          rows={rows.map(({ id, title, recipient, dueDate, completedAt }) => ({ id, cells: [title, recipient, civilDate(dueDate),
            completedAt ? "Concluída" : "Pendente", ...(canWrite ? [completedAt ? "—" : <div key="actions" className="record-actions">{editLink(id, title)}<RecordAction save={save} action="complete" id={id} label="Concluir" /></div>] : [])] }))} /></section></>;
      }
      case "contratos": {
        const rows = await readContracts(db, organizationId);
        const editing = rows.find(({ id }) => id === search.editar);
        return <>{canWrite && <EditPanel title={editing ? "Editar contrato" : "Novo contrato"} action="contract" save={save} editing={editing?.id} back={sectionUrl}><Field name="title" label="Título" value={editing?.title} /><Field name="counterparty" label="Contraparte" value={editing?.counterparty} />
          <Field name="startDate" label="Início" type="date" optional value={editing?.startDate ?? ""} /><Field name="endDate" label="Término" type="date" optional value={editing?.endDate ?? ""} />
          <Field name="noticeDays" label="Prazo de aviso em dias" type="number" value={editing?.noticeDays ?? 30} />
        </EditPanel>}<section className="card panel"><h2>Contratos cadastrados</h2><DataTable headers={canWrite ? ["Título", "Contraparte", "Início", "Término", "Prazo de aviso", "Ações"] : ["Título", "Contraparte", "Início", "Término", "Prazo de aviso"]} empty="Nenhum contrato cadastrado."
          rows={rows.map(({ id, title, counterparty, startDate, endDate, noticeDays }) => ({ id, cells: [title, counterparty, civilDate(startDate), civilDate(endDate), noticeDays + " dias", ...(canWrite ? [editLink(id, title)] : [])] }))} /></section></>;
      }
      case "relatorios": {
        const inventory = await readInventory(db, organization);
        return <section className="card panel"><div className="table-heading"><h2>Inventário por situação</h2><a href={base + "/relatorios/exportar"}>Baixar CSV</a></div>
          <DataTable headers={["Situação", "Documentos"]} empty="Nenhum documento cadastrado."
            rows={Object.entries(documentLabels).map(([id, label]) => ({ id, cells: [label, inventory.filter(({ status }) => id === status).length] }))} />
        </section>;
      }
      case "auditoria": {
        const rows = await readAudit(db, organizationId);
        const formatter = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: organization.timezone });
        return <section className="card panel"><h2>Últimas atividades</h2><DataTable headers={["Ação", "Data e hora", "ID do usuário"]} empty="Nenhuma atividade registrada."
          rows={rows.map(({ id, date, action, actor }) => ({ id, cells: [labels[action] ?? action, formatter.format(date), actor] }))} /></section>;
      }
      case "configuracoes": {
        const rows = await readCategories(db, organizationId);
        const notices = await readDocumentNotices(db, organizationId);
        const editing = rows.find(({ id }) => id === search.editar);
        const formatter = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: organization.timezone });
        const mailLabels: Record<string, string> = { pending: "Pendente", sent: "Enviado", failed: "Falhou", skipped: "Ignorado" };
        const thresholdLabel = (threshold: number) => threshold < 0 ? "Vencido" : threshold === 0 ? "No vencimento" : threshold + (threshold === 1 ? " dia antes" : " dias antes");
        const billing = await readBillingOverview(db, organizationId);
        const billingCurrency = (["BRL", "USD", "EUR"].includes(organization.currency) ? organization.currency : "BRL") as BillingCurrency;
        const currentPlan = billing.subscription ? findCommercialPlan(billing.subscription.plan) : undefined;
        const billingDate = (value: Date | null | undefined) => value ? formatter.format(value) : "—";
        const alreadySubscribed = hasProviderSubscription(billing.subscription
          ? { ...snapshotOf(billing.subscription)!, providerSubscriptionId: billing.subscription.providerSubscriptionId }
          : null);
        const billingPanel = async () => <section className="card panel" id="assinatura"><h2>Assinatura</h2>
          {search.assinatura === "sucesso" && <p role="status">Assinatura registrada. A confirmação pode levar alguns instantes.</p>}
          {search.assinatura === "cancelado" && <p role="status">Checkout cancelado; nenhuma cobrança foi feita.</p>}
          {search.assinatura === "indisponivel" && <p role="alert">Cobrança ainda não configurada neste ambiente.</p>}
          {search.assinatura === "ja-assinante" && <p role="status">Você já tem uma assinatura. Troca de plano, pagamento e cancelamento são em “Gerenciar assinatura e faturas”.</p>}
          {billing.subscription ? <>
            <p>Plano <strong>{currentPlan?.name}</strong> · {formatPlanPrice(billing.subscription.plan, billingCurrency, organization.locale)}/mês · {subscriptionStatusLabels[billing.subscription.status]}</p>
            {billing.subscription.status === "trialing" && <p className="muted">Teste grátis até {billingDate(billing.subscription.trialEndsAt)}, com limites do plano Pro. Sem cartão cadastrado, o acesso vira somente leitura ao fim do teste.</p>}
            {billing.access === "grace" && <p role="alert">Pagamento pendente. Regularize para não entrar em somente leitura após a carência de 7 dias.</p>}
            {billing.access === "readonly" && <p role="alert">Acesso somente leitura: assine ou regularize o pagamento para voltar a cadastrar. Seus dados continuam salvos.</p>}
            {billing.subscription.currentPeriodEnd && billing.subscription.status !== "trialing" && <p className="muted">Período atual até {billingDate(billing.subscription.currentPeriodEnd)}{billing.subscription.cancelAt ? " · cancelamento agendado" : ""}.</p>}
          </> : <p className="muted">Empresa anterior à cobrança: sem assinatura e sem limites até assinar um plano.</p>}
          {billing.limits
            ? <p className="muted">Uso: {billing.usage.documents} de {billing.limits.documents} documentos ativos · {billing.usage.members} de {billing.limits.members} membros{billing.usage.pendingInvitations > 0 ? ` (+ ${billing.usage.pendingInvitations} convite${billing.usage.pendingInvitations === 1 ? "" : "s"} pendente${billing.usage.pendingInvitations === 1 ? "" : "s"}, que conta${billing.usage.pendingInvitations === 1 ? "" : "m"} no limite)` : ""}.</p>
            : <p className="muted">Uso: {billing.usage.documents} documentos ativos · {billing.usage.members} membros.</p>}
          {!can(role, "billing")
            ? <p className="muted">Somente o proprietário gerencia a assinatura e a cobrança.</p>
            : stripeConfigured() ? <div className="record-actions">
            {!alreadySubscribed && commercialPlans.map((plan) => <form key={plan.id} action="/api/billing/checkout" method="post">
              <input type="hidden" name="organizationId" value={organizationId} />
              <input type="hidden" name="plan" value={plan.id} />
              <button className="button" type="submit">Assinar {plan.name}</button>
            </form>)}
            {billing.subscription?.providerCustomerId && <form action="/api/billing/portal" method="post">
              <input type="hidden" name="organizationId" value={organizationId} />
              <button className="quiet-button" type="submit">Gerenciar assinatura e faturas</button>
            </form>}
          </div> : <p className="muted">Cobrança ainda não configurada neste ambiente.</p>}
          <small className="muted">Pagamento processado pela Stripe (cartão e boleto em BRL). Troca de plano e cancelamento valem no próximo ciclo, sem pró-rata.</small>
        </section>;
        const preservedAlerts = <>{organization.documentAlertsEnabled && <input type="hidden" name="documentAlertsEnabled" value="on" />}
          {organization.documentAlertDays.map((day) => <input key={day} type="hidden" name="documentAlertDays" value={day} />)}</>;
        const teamData = await listTeam(db, organizationId);
        const teamMessage = search.equipe && Object.hasOwn(teamMessages, search.equipe)
          ? teamMessages[search.equipe] : undefined;
        const transferable = teamData.members.filter((member) =>
          member.id !== user.id && invitableRoles.includes(member.role as typeof invitableRoles[number]));
        const teamPanel = <section className="card panel" id="equipe"><h2>Equipe</h2>
          {teamMessage && <p role={teamMessage.alert ? "alert" : "status"}>{teamMessage.text}</p>}
          <p className="muted">Papéis: proprietário (tudo, inclusive cobrança), administrador (conteúdo, configurações e equipe), editor (documentos e lotes; pode ser responsável por alertas) e visualizador (somente leitura). Convite pendente conta no limite de membros do plano.</p>
          <h3>Membros</h3>
          <div className="table-scroll"><table><thead><tr><th scope="col">Pessoa</th><th scope="col">Papel</th><th scope="col">Ações</th></tr></thead>
            <tbody>{teamData.members.map((member) => {
              const manageable = member.id !== user.id && member.role !== "owner";
              return <tr key={member.id}>
                <th scope="row">{member.name ?? member.email}{member.name && <><br /><small className="muted">{member.email}</small></>}{member.id === user.id && <small className="muted"> (você)</small>}</th>
                <td>{manageable
                  ? <form action={team} className="record-actions">
                      <input type="hidden" name="teamAction" value="role" />
                      <input type="hidden" name="userId" value={member.id} />
                      <label className="sr-only" htmlFor={"papel-" + member.id}>Papel de {member.name ?? member.email}</label>
                      <select id={"papel-" + member.id} name="role" defaultValue={member.role}>
                        {invitableRoles.map((option) => <option key={option} value={option}>{roleLabels[option]}</option>)}
                      </select>
                      <button className="quiet-button" type="submit">Salvar papel</button>
                    </form>
                  : roleLabels[member.role]}</td>
                <td>{manageable
                  ? <form action={team}>
                      <input type="hidden" name="teamAction" value="remove" />
                      <input type="hidden" name="userId" value={member.id} />
                      <button className="quiet-button" type="submit">Remover</button>
                    </form>
                  : "—"}</td>
              </tr>;
            })}</tbody></table></div>
          <h3>Convidar pessoa</h3>
          <form action={team} className="module-form">
            <input type="hidden" name="teamAction" value="invite" />
            <div className="module-fields">
              <Field name="email" label="E-mail da pessoa convidada" type="email" />
              <Field name="role" label="Papel"><select name="role" defaultValue="editor">
                {invitableRoles.map((option) => <option key={option} value={option}>{roleLabels[option]}</option>)}
              </select></Field>
            </div>
            <ul className="muted">{invitableRoles.map((option) =>
              <li key={option}><strong>{roleLabels[option]}:</strong> {roleDescriptions[option]}</li>)}</ul>
            <small className="muted">O convite expira em 7 dias e só pode ser aceito entrando ou criando conta com esse e-mail.</small>
            <div className="record-actions"><button className="button" type="submit">Enviar convite</button></div>
          </form>
          <h3>Convites pendentes</h3>
          {teamData.invitations.length
            ? <div className="table-scroll"><table><thead><tr><th scope="col">E-mail</th><th scope="col">Papel</th><th scope="col">Situação</th><th scope="col">Expira em</th><th scope="col">Ações</th></tr></thead>
              <tbody>{teamData.invitations.map((invitation) => <tr key={invitation.id}>
                <th scope="row">{invitation.email}</th>
                <td>{roleLabels[invitation.role]}</td>
                <td>{invitation.status === "expired" ? "Expirado" : "Pendente"}</td>
                <td>{formatter.format(invitation.expiresAt)}</td>
                <td><div className="record-actions">
                  <form action={team}>
                    <input type="hidden" name="teamAction" value="resend" />
                    <input type="hidden" name="invitationId" value={invitation.id} />
                    <button className="quiet-button" type="submit">Reenviar</button>
                  </form>
                  <form action={team}>
                    <input type="hidden" name="teamAction" value="revoke" />
                    <input type="hidden" name="invitationId" value={invitation.id} />
                    <button className="quiet-button" type="submit">Revogar</button>
                  </form>
                </div></td>
              </tr>)}</tbody></table></div>
            : <p className="muted">Nenhum convite pendente.</p>}
          {can(role, "organization-owner") && transferable.length > 0 && <>
            <h3>Transferir propriedade</h3>
            <p className="muted">O novo proprietário assume também a cobrança. Você continua como administrador. A empresa nunca fica sem proprietário.</p>
            <form action={team} className="module-form">
              <input type="hidden" name="teamAction" value="transfer" />
              <div className="module-fields">
                <Field name="userId" label="Novo proprietário"><select name="userId" required defaultValue="">
                  <option value="" disabled>Escolha um membro</option>
                  {transferable.map((member) => <option key={member.id} value={member.id}>{member.name ?? member.email} ({roleLabels[member.role]})</option>)}
                </select></Field>
              </div>
              <div className="record-actions"><button className="quiet-button" type="submit">Transferir propriedade</button></div>
            </form>
          </>}
        </section>;
        return <><ProductModuleSetting id={organizationId} enabled={productsEnabled} /><EditPanel title="Preferências da empresa" action="settings" save={save} id="preferencias">
          <Field name="name" label="Nome" value={organization.name} />
          <Field name="expiryWindow" label="Antecedência de vencimento em dias" type="number" value={organization.expiryWindow} />
          {preservedAlerts}
        </EditPanel><EditPanel title="Alertas de documentos" action="settings" save={save} id="alertas-documentos">
          <input type="hidden" name="name" value={organization.name} />
          <input type="hidden" name="expiryWindow" value={organization.expiryWindow} />
          <label className="check-field"><input name="documentAlertsEnabled" type="checkbox" defaultChecked={organization.documentAlertsEnabled} /> Enviar alertas de vencimento de documentos por e-mail</label>
          {documentAlertDayOptions.map((day) => <label className="check-field" key={day}><input name="documentAlertDays" type="checkbox" value={day} defaultChecked={organization.documentAlertDays.includes(day)} /> {day === 0 ? "No dia do vencimento" : day + (day === 1 ? " dia antes" : " dias antes")}</label>)}
          <small className="muted">Um e-mail-resumo diário por responsável. Documentos vencidos também geram alerta. Sem nenhuma faixa marcada, volta ao padrão (30, 15, 7, 1 e 0 dias).</small>
        </EditPanel><section className="card panel"><h2>Histórico recente de alertas</h2>
          <DataTable headers={["Documento", "Validade", "Faixa", "E-mail", "Registrado em"]} empty="Nenhum alerta de documento registrado."
            rows={notices.map((notice) => ({ id: notice.id, cells: [notice.title, civilDate(notice.expiryDate),
              thresholdLabel(notice.threshold), notice.mailState ? mailLabels[notice.mailState] : "—",
              formatter.format(notice.createdAt)] }))} />
        </section>{await billingPanel()}{teamPanel}<EditPanel title={editing ? "Editar categoria" : "Nova categoria"} action="category" save={save} editing={editing?.id} back={sectionUrl}>
          <Field name="name" label="Nome da categoria" value={editing?.name} /><label className="check-field"><input name="requiresExpiry" type="checkbox" defaultChecked={editing?.requiresExpiry} /> Exigir data de validade</label>
        </EditPanel><section className="card panel"><h2>Categorias</h2><DataTable headers={["Categoria", "Validade obrigatória", "Ações"]} empty="Nenhuma categoria cadastrada."
          rows={rows.map(({ id, name, requiresExpiry }) => ({ id, cells: [name, requiresExpiry ? "Sim" : "Não", editLink(id, name)] }))} /></section></>;
      }
    }
    }
    return { organization, role, productsEnabled, content: await render() };
  });
  if (!screen) notFound();
  return <Shell organization={screen.organization} section={section} role={screen.role} productsEnabled={screen.productsEnabled}>{search.resultado === "limite-documentos" && <p className="card panel" role="alert">Limite de documentos ativos do plano atingido. Arquive documentos ou faça upgrade em Configurações → Assinatura.</p>}{search.resultado === "somente-leitura" && <p className="card panel" role="alert">Acesso somente leitura no momento. Regularize a assinatura em Configurações → Assinatura para voltar a cadastrar.</p>}{search.resultado === "erro" && <p className="card panel" role="alert">{section === "produtos" ? productCopy.error : "Confira os campos e verifique se o registro já existe."}</p>}{search.resultado === "salvo" && <p className="card panel" role="status">{productCopy.saved}</p>}{screen.content}</Shell>;
}
