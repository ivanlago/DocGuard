import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ZodError } from "zod";
import { getDatabase } from "../../../db/client";
import { batchImportHeader, importBatchCsv } from "../../../services/batch-import";
import { saveMonitoringFile } from "../../../services/monitoring-files";
import { defaultAlertDays, dispositions, filterMonitoredBatches, mutateProductMonitoring, readProductMonitoring } from "../../../services/product-monitoring";
import type { BatchFilters } from "../../../services/product-monitoring";
import { WorkspaceInputError } from "../../../services/workspace";
import { can, canBeAlertResponsible, type MemberRole } from "../../../domain/permissions";
import { requireSession } from "../session";
import { DataTable, EditPanel, Field } from "./fields";
import { getSectionsCopy, type SectionsCopy } from "../../../i18n/sections";
import { formatAppDate, formatAppNumber } from "../../../i18n/server";
import type { Locale } from "../../../i18n/locales";
import { LabelReview } from "./label-review";

type Search = BatchFilters & { produto?:string; lote?:string; resultado?:string };
type Data = Awaited<ReturnType<typeof readProductMonitoring>>;

async function saveProductModule(organizationId: string, form: FormData) {
  "use server";
  const {user} = await requireSession();
  const base = "/workspace/" + organizationId;
  const destination = base + (form.get("action") === "toggle" ? "/configuracoes" : "/produtos");
  let saved;
  try {
    saved = await mutateProductMonitoring(getDatabase(),user.id,organizationId,Object.fromEntries(form));
  } catch (error) {
    const code = error instanceof Error ? (error.cause as {code?:string} | undefined)?.code : undefined;
    if (error instanceof WorkspaceInputError || error instanceof ZodError || code === "23505") {
      redirect(destination + "?resultado=erro");
    }
    throw error;
  }
  if (!saved) notFound();
  redirect(destination + "?resultado=salvo");
}

export function ProductModuleSetting({id, enabled, locale = "pt-BR"}: {id:string; enabled:boolean; locale?:Locale}) {
  const copy = getSectionsCopy(locale).product;
  return <section className="card panel">
    <h2>{copy.title}</h2><p>{copy.settings}</p>
    <form action={saveProductModule.bind(null,id)}>
      <input type="hidden" name="action" value="toggle" />
      <button className="quiet-button" name="enabled" value={String(!enabled)}>{enabled ? copy.disable : copy.enable}</button>
    </form>
  </section>;
}

async function uploadFile(organizationId: string, kind: "product" | "batch", parentId: string, form: FormData) {
  "use server";
  const {user} = await requireSession();
  const path = "/workspace/" + organizationId + "/produtos?" + (kind === "product" ? "produto=" : "lote=") + parentId;
  form.set("kind",kind);
  form.set("parentId",parentId);
  let saved;
  try {
    saved = await saveMonitoringFile(getDatabase(),user.id,organizationId,form);
  } catch (error) {
    if (error instanceof WorkspaceInputError || error instanceof ZodError) redirect(path + "&resultado=arquivo-invalido#arquivos");
    throw error;
  }
  if (!saved) notFound();
  redirect(path + "&resultado=salvo#arquivos");
}

async function importBatches(organizationId:string,form:FormData) {
  "use server";
  const {user} = await requireSession();
  const path = "/workspace/" + organizationId + "/produtos";
  let saved;
  try {
    saved = await importBatchCsv(user.id,organizationId,form.get("csv"));
  } catch (error) {
    if (error instanceof WorkspaceInputError || error instanceof ZodError) redirect(path + "?resultado=importacao-invalida#importacao");
    throw error;
  }
  if (!saved) notFound();
  redirect(path + "?resultado=salvo");
}

export function ProductModule({id,data,search,timezone,role,locale = "pt-BR"}: {id:string;data:Data;search:Search;timezone:string;role:MemberRole;locale?:Locale}) {
  const t = getSectionsCopy(locale);
  const copy = t.product;
  const date = (value: string | null) => value ? formatAppDate(value, locale) : "—";
  const num = (value: number) => formatAppNumber(value, locale);
  const canWrite = can(role, "write-content");
  const canSettings = can(role, "settings");
  const path = "/workspace/" + id + "/produtos";
  const save = saveProductModule.bind(null,id);
  const products = new Map(data.products.map(product => [product.id,product]));
  const documents = new Map(data.documents.map(document => [document.id,document.title]));
  const people = new Map(data.people.map(person => [person.id,person.name ?? person.email]));
  const dateTime = new Intl.DateTimeFormat(locale,{dateStyle:"short",timeStyle:"short",timeZone:timezone});
  const editingProduct = products.get(search.produto ?? "");
  const selected = data.batches.find(batch => batch.id === search.lote);
  const active = data.batches.filter(batch => !batch.closedAt);
  const valid = active.filter(batch => batch.status === "valid").length;
  const soon = active.filter(batch => ["upcoming","today"].includes(batch.status)).length;
  const expired = active.filter(batch => batch.status === "expired").length;
  const acted = new Set(data.actions.map(action => action.batchId));
  const {q, status, mes, categoria, unidade, responsavel, produtoId} = search;
  const filters = {q, status, mes, categoria, unidade, responsavel, produtoId};
  const rows = filterMonitoredBatches(data, filters);
  const branches = [...new Set(data.batches.flatMap(batch => batch.branch ? [batch.branch] : []))].sort((a,b) => a.localeCompare(b, locale));
  const filterFields = [
    {name:"produtoId", label:copy.product, value:produtoId, options:data.products.map(({id,name}) => [id,name])},
    {name:"categoria", label:copy.productFields.category, value:categoria, options:data.categories.map(({name}) => [name,name])},
    {name:"unidade", label:copy.batchFields.branch, value:unidade, options:branches.map(branch => [branch,branch])},
    {name:"responsavel", label:copy.responsible, value:responsavel, options:[...people]},
  ];
  return <>
    {canSettings && process.env.PRODUCT_ALERT_EMAIL_ENABLED === "true" && <section className="card panel">
      <h2>{copy.noticeEmail}</h2><p>{copy.noticeEmailHelp}</p>
      <form action={save}>
        <input name="action" type="hidden" value="email-alerts" />
        <button className="quiet-button" name="enabled" value={String(!data.emailAlerts)}>
          {data.emailAlerts ? copy.disableEmail : copy.enableEmail}
        </button>
      </form>
    </section>}
    <div className="metrics dashboard-metrics">
      {[[copy.monitored,active.length],[copy.valid,valid],[copy.upcoming,soon],[copy.expired,expired],
        [copy.pending,active.filter(batch => batch.status === "expired" && !acted.has(batch.id)).length],
        [copy.closed,data.batches.length-active.length]].map(([label,value]) =>
        <div key={label} className="card metric"><span>{label}</span><strong>{num(Number(value))}</strong></div>)}
    </div>
    <section className="card panel">
      <div className="table-heading"><h2>{copy.batches}</h2><div className="record-actions">
        <Link href={"/workspace/" + id + "/calendario"}>{copy.openCalendar}</Link>
        <Link href={{pathname:path + "/exportar", query:filters}}>{copy.export}</Link>
      </div></div>
      {active.length > 0 && <div className="batch-distribution" role="img"
        aria-label={`${copy.valid} ${num(valid)}, ${copy.upcoming} ${num(soon)}, ${copy.expired} ${num(expired)}`}>
        <span style={{flexGrow:valid}} data-state="valid" />
        <span style={{flexGrow:soon}} data-state="upcoming" />
        <span style={{flexGrow:expired}} data-state="expired" />
      </div>}
      <form className="module-filters">
        <Field name="q" label={copy.filterSearch} value={search.q} optional />
        <Field name="mes" label={copy.calendar} type="month" value={search.mes} optional />
        {filterFields.map(({name,label,value,options}) => <Field key={name} name={name} label={label}>
          <select name={name} defaultValue={value ?? ""}>
            <option value="">{copy.all}</option>
            {options.map(([key,label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </Field>)}
        <Field name="status" label={copy.status}><select name="status" defaultValue={search.status ?? ""}>
          <option value="">{copy.all}</option>
          {["valid","upcoming","today","expired"].map(key => <option key={key} value={key}>{t.documentStatus[key as keyof typeof t.documentStatus]}</option>)}
          <option value="closed">{copy.closed}</option>
        </select></Field>
        <button className="button">{copy.filter}</button>
      </form>
      <DataTable headers={[copy.product,copy.batchFields.code,copy.date,copy.status,copy.days,copy.criticality,copy.operational,copy.open]} empty={copy.noBatches}
        rows={rows.map(batch => ({id:batch.id,cells:[
          products.get(batch.productId)?.name,batch.code,date(batch.expiryDate),
          <span key="status" className={"status "+batch.status}>{t.documentStatus[batch.status]}</span>,
          num(batch.days),batch.closedAt || batch.alert === undefined ? "—" : num(batch.alert),batch.closedAt ? copy.closed : copy.active,
          <Link key="open" href={path+"?lote="+batch.id+"#lote"}>{copy.open}</Link>,
        ]}))} />
    </section>
    {selected && <section className="card panel" id="lote">
      <h2>{products.get(selected.productId)?.name} · {selected.code}</h2>
      {selected.quantityUpdatedAt && <p>{copy.savedQuantityAt} · {dateTime.format(selected.quantityUpdatedAt)}</p>}
      <p>{copy.batchFields.referenceQuantity} · {selected.referenceQuantity ?? "—"} {selected.referenceQuantity && products.get(selected.productId)?.unit}</p>
      {selected.documentId && <p>{copy.linkedDocument} · {documents.get(selected.documentId)}</p>}
      <h3>{copy.noticeHistory}</h3>
      <DataTable headers={[copy.recordedAt,copy.date,copy.criticality,copy.delivery]} empty={copy.noNotices}
        rows={data.notices.filter(notice => notice.batchId === selected.id).map(notice => ({id:notice.id,cells:[
          dateTime.format(notice.createdAt),date(notice.expiryDate),notice.threshold === -1 ? copy.escalated : num(notice.threshold),
          notice.mailState ? copy.deliveryState[notice.mailState] : "—",
        ]}))} />
      <h3>{copy.actions}</h3>
      <DataTable headers={[copy.lastAction,copy.responsible,copy.batchFields.notes,copy.supportingDocument]} empty={copy.emptyActions}
        rows={data.actions.filter(action => action.batchId === selected.id).map(action => ({
          id:action.id,cells:[((t.dispositions as Record<string,string>)[action.action] ?? action.action)+" · "+dateTime.format(action.createdAt),people.get(action.actorId) ?? "—",action.notes,
            action.documentId ? documents.get(action.documentId) : "—"],
        }))} />
      {canWrite && !selected.closedAt && <form action={save} className="module-form">
        <input type="hidden" name="action" value="disposition" /><input type="hidden" name="id" value={selected.id} />
        <Field name="kind" label={copy.lastAction}><select name="kind" required defaultValue="">
          <option value="" disabled>—</option>{dispositions.map(kind => <option key={kind} value={kind}>{t.dispositions[kind]}</option>)}
        </select></Field>
        <Field name="customKind" label={copy.customDisposition} optional />
        <Field name="notes" label={copy.batchFields.notes} optional />
        <DocumentSelect label={copy.supportingDocument} documents={data.documents} copy={copy} />
        <button className="button">{copy.disposition}</button>
      </form>}
    </section>}
    {selected && <MonitoringFiles path={path} organizationId={id} parentId={selected.id} kind="batch" copy={copy} locale={locale}
      files={data.files.filter(file => file.batchId === selected.id)} canUpload={canWrite && !selected.closedAt} canWrite={canWrite} />}
    {canWrite && products.size > 0 && !selected?.closedAt && <EditPanel title={selected ? copy.editBatch : copy.newBatch} action="batch" save={save} editing={selected?.id} back={path} button={copy.newBatch}>
      <Field name="productId" label={copy.product}><select name="productId" required defaultValue={selected?.productId ?? ""}>
        <option value="" disabled>—</option>{data.products.map(product => <option key={product.id} value={product.id}>{product.name} · {product.category}</option>)}
      </select></Field>
      {Object.entries(copy.batchFields).map(([name,label]) => <Field key={name} name={name} label={label}
        value={selected?.[name as keyof typeof copy.batchFields] ?? ""} optional={name !== "code"} />)}
      <Field name="manufacturedOn" label={copy.manufactured} type="date" optional value={selected?.manufacturedOn ?? ""} />
      <Field name="expiryDate" label={copy.date} type="date" value={selected?.expiryDate} />
      <Field name="responsibleId" label={copy.responsible}><select name="responsibleId" defaultValue={selected?.responsibleId ?? ""}>
        <option value="">{copy.unassigned}</option>{data.people.filter(person => canBeAlertResponsible(person.role) && person.emailVerified).map(person => <option key={person.id} value={person.id}>{person.name ?? person.email}</option>)}
      </select></Field>
      <DocumentSelect label={copy.linkedDocument} documents={data.documents} value={selected?.documentId} copy={copy} />
      <Field name="alertDays" label={copy.alerts} optional value={selected?.alertDays?.join(", ") ?? ""} />
      <Field name="customFields" label={copy.customFields}><textarea name="customFields" maxLength={1000}
        defaultValue={selected?.customFields ?? ""} rows={3} /></Field>
      <small>{copy.reference} {copy.alertPriority}</small>
    </EditPanel>}
    {canWrite && <EditPanel id="produto" title={editingProduct ? copy.editProduct : copy.newProduct} action="product" save={save} editing={editingProduct?.id} back={path} button={copy.newProduct}>
      <Field name="category" label={copy.productFields.category}>
        <input id="category" name="category" required list="product-categories" maxLength={160} defaultValue={editingProduct?.category} />
        <datalist id="product-categories">{data.categories.map(category => <option key={category.name} value={category.name} />)}</datalist>
      </Field>
      {Object.entries(copy.productFields).filter(([name]) => name !== "category").map(([name,label]) => <Field key={name} name={name} label={label}
        value={editingProduct?.[name as keyof typeof copy.productFields] ?? ""} optional={name !== "name" && name !== "category"} />)}
      <Field name="alertDays" label={copy.alerts} optional value={editingProduct?.alertDays?.join(", ") ?? ""} />
      <Field name="customFields" label={copy.customFields}><textarea name="customFields" maxLength={1000}
        defaultValue={editingProduct?.customFields ?? ""} rows={3} /></Field>
    </EditPanel>}
    {editingProduct && !selected && <MonitoringFiles path={path} organizationId={id} parentId={editingProduct.id} kind="product" copy={copy} locale={locale}
      files={data.files.filter(file => file.productId === editingProduct.id)} canUpload={canWrite} canWrite={canWrite} />}
    {search.resultado === "arquivo-invalido" && <p role="alert">{copy.fileError}</p>}
    {canWrite && products.size > 0 && <section className="card panel" id="importacao">
      <h2>{copy.batchImport}</h2><p>{copy.batchImportHelp}</p>
      <p><code>{batchImportHeader}</code></p>
      {search.resultado === "importacao-invalida" && <p role="alert">{copy.importError}</p>}
      <form action={importBatches.bind(null,id)} className="module-form">
        <Field name="csv" label={copy.csvFile}><input name="csv" type="file" accept=".csv,text/csv" required /></Field>
        <button className="button">{copy.batchImport}</button>
      </form>
    </section>}
    <section className="card panel"><h2>{copy.products}</h2>
      <DataTable headers={[copy.product,copy.productFields.category,copy.open]} empty={copy.noProducts}
        rows={data.products.map(product => ({id:product.id,cells:[product.name,product.category,
          <Link key="edit" href={path+"?produto="+product.id+"#produto"}>{copy.open}</Link>]}))} />
    </section>
    <section className="card panel">
      <h2>{copy.categories}</h2>
      <p>{copy.alertPriority}</p>
      <p>{copy.standardAlert} · {defaultAlertDays.map(num).join(", ")}</p>
      <DataTable headers={[copy.productFields.category, copy.alerts]} empty={copy.noProducts}
        rows={data.categories.map(category => ({id:category.name,cells:[category.name,category.alertDays?.map(num).join(", ") ?? copy.standardAlert]}))} />
      {canSettings && <form action={save} className="module-form">
        <input type="hidden" name="action" value="category" />
        <Field name="category-name" label={copy.productFields.category}>
          <input id="category-name" name="name" required maxLength={160} list="product-categories" />
        </Field>
        <Field name="category-alerts" label={copy.alerts}>
          <input id="category-alerts" name="alertDays" maxLength={100} />
        </Field>
        <button className="button">{copy.saveCategory}</button>
      </form>}
    </section>
  </>;
}

function MonitoringFiles({path, organizationId, parentId, kind, files, canUpload, canWrite, copy, locale = "pt-BR"}: {
  path:string; organizationId:string; parentId:string; kind:"product" | "batch"; files:Data["files"]; canUpload:boolean; canWrite:boolean; copy:SectionsCopy["product"]; locale?:Locale;
}) {
  const title = kind === "product" ? copy.productPhoto : copy.batchFiles;
  return <section className="card panel" id="arquivos">
    <h3>{title}</h3>
    {!!files.length && <ul>{files.map(file => <li key={file.id}>
      <a href={path + "/arquivos/" + file.id}>{file.name}</a>
      {canWrite && process.env.PRODUCT_LABEL_OCR_ENABLED === "true" && !!process.env.OPENAI_API_KEY && file.mediaType.startsWith("image/")
        && <LabelReview endpoint={path + "/arquivos/" + file.id + "/leitura"} locale={locale} />}
    </li>)}</ul>}
    {canUpload && <form action={uploadFile.bind(null,organizationId,kind,parentId)} className="module-form">
      <Field name="file" label={title}>
        <input name="file" type="file" accept={kind === "product" ? "image/png,image/jpeg" : "image/png,image/jpeg,application/pdf"} required />
      </Field>
      <small>{kind === "product" ? copy.photoHelp : copy.batchFileHelp}</small>
      <button className="button">{copy.uploadFile}</button>
    </form>}
  </section>;
}

function DocumentSelect({label, documents, value, copy}: {label:string; documents:Data["documents"]; value?:string | null; copy:SectionsCopy["product"]}) {
  return <Field name="documentId" label={label}>
    <select name="documentId" defaultValue={value ?? ""}>
      <option value="">{copy.noLinkedDocument}</option>
      {documents.filter(document => !document.archivedAt || document.id === value).map(document =>
        <option key={document.id} value={document.id}>{document.title}</option>)}
    </select>
  </Field>;
}
