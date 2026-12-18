import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ZodError } from "zod";
import { getDatabase } from "../../../db/client";
import { productCopy as copy } from "../../../domain/product-monitoring-copy";
import { defaultAlertDays, dispositions, mutateProductMonitoring, readProductMonitoring } from "../../../services/product-monitoring";
import { documentLabels, WorkspaceInputError } from "../../../services/workspace";
import { requireSession } from "../session";
import { civilDate, DataTable, EditPanel, Field } from "./fields";

type Search = { q?: string; status?: string; mes?: string; resultado?: string; produto?: string; lote?: string };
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

export function ProductModuleSetting({id, enabled}: {id:string; enabled:boolean}) {
  return <section className="card panel">
    <h2>{copy.title}</h2><p>{copy.settings}</p>
    <form action={saveProductModule.bind(null,id)}>
      <input type="hidden" name="action" value="toggle" />
      <button className="quiet-button" name="enabled" value={String(!enabled)}>{enabled ? copy.disable : copy.enable}</button>
    </form>
  </section>;
}

export function ProductModule({id,data,search,timezone}: {id:string;data:Data;search:Search;timezone:string}) {
  const path = "/workspace/" + id + "/produtos";
  const save = saveProductModule.bind(null,id);
  const products = new Map(data.products.map(product => [product.id,product]));
  const people = new Map(data.people.map(person => [person.id,person.name ?? person.email]));
  const dateTime = new Intl.DateTimeFormat("pt-BR",{dateStyle:"short",timeStyle:"short",timeZone:timezone});
  const editingProduct = products.get(search.produto ?? "");
  const selected = data.batches.find(batch => batch.id === search.lote);
  const active = data.batches.filter(batch => !batch.closedAt);
  const valid = active.filter(batch => batch.status === "valid").length;
  const soon = active.filter(batch => ["upcoming","today"].includes(batch.status)).length;
  const expired = active.filter(batch => batch.status === "expired").length;
  const acted = new Set(data.actions.map(action => action.batchId));
  const rows = data.batches.filter(batch => {
    const product = products.get(batch.productId);
    const query = typeof search.q === "string" ? search.q.trim().toLocaleLowerCase("pt-BR") : "";
    const status = batch.closedAt ? "closed" : batch.status;
    return (!search.status || status === search.status)
      && (!search.mes || batch.expiryDate.startsWith(search.mes + "-"))
      && (!query || [product?.name,product?.category,batch.code,batch.branch,people.get(batch.responsibleId ?? "")]
        .some(value => value?.toLocaleLowerCase("pt-BR").includes(query)));
  });
  return <>
    <div className="metrics dashboard-metrics">
      {[[copy.monitored,active.length],[copy.valid,valid],[copy.upcoming,soon],[copy.expired,expired],
        [copy.pending,active.filter(batch => batch.status === "expired" && !acted.has(batch.id)).length],
        [copy.closed,data.batches.length-active.length]].map(([label,value]) =>
        <div key={label} className="card metric"><span>{label}</span><strong>{value}</strong></div>)}
    </div>
    <section className="card panel">
      <div className="table-heading"><h2>{copy.batches}</h2><div className="record-actions">
        <Link href={"/workspace/" + id + "/calendario"}>{copy.openCalendar}</Link>
        <Link href={path + "/exportar"}>{copy.export}</Link>
      </div></div>
      {active.length > 0 && <div className="batch-distribution" role="img"
        aria-label={`${copy.valid} ${valid}, ${copy.upcoming} ${soon}, ${copy.expired} ${expired}`}>
        <span style={{flexGrow:valid}} data-state="valid" />
        <span style={{flexGrow:soon}} data-state="upcoming" />
        <span style={{flexGrow:expired}} data-state="expired" />
      </div>}
      <form className="module-filters">
        <Field name="q" label={[copy.product,copy.productFields.category,copy.batchFields.branch,copy.responsible].join(", ")} value={search.q} optional />
        <Field name="mes" label={copy.calendar} type="month" value={search.mes} optional />
        <Field name="status" label={copy.status}><select name="status" defaultValue={search.status ?? ""}>
          <option value="">{copy.all}</option>
          {["valid","upcoming","today","expired"].map(key => <option key={key} value={key}>{documentLabels[key as keyof typeof documentLabels]}</option>)}
          <option value="closed">{copy.closed}</option>
        </select></Field>
        <button className="button">{copy.filter}</button>
      </form>
      <DataTable headers={[copy.product,copy.batchFields.code,copy.date,copy.status,copy.days,copy.criticality,copy.operational,copy.open]} empty={copy.noBatches}
        rows={rows.map(batch => ({id:batch.id,cells:[
          products.get(batch.productId)?.name,batch.code,civilDate(batch.expiryDate),
          <span key="status" className={"status "+batch.status}>{documentLabels[batch.status]}</span>,
          batch.days,batch.closedAt ? "—" : batch.alert ?? "—",batch.closedAt ? copy.closed : copy.active,
          <Link key="open" href={path+"?lote="+batch.id+"#lote"}>{copy.open}</Link>,
        ]}))} />
    </section>
    {selected && <section className="card panel" id="lote">
      <h2>{products.get(selected.productId)?.name} · {selected.code}</h2>
      {selected.quantityUpdatedAt && <p>{copy.savedQuantityAt} · {dateTime.format(selected.quantityUpdatedAt)}</p>}
      <p>{copy.batchFields.referenceQuantity} · {selected.referenceQuantity ?? "—"} {selected.referenceQuantity && products.get(selected.productId)?.unit}</p>
      <h3>{copy.actions}</h3>
      <DataTable headers={[copy.lastAction,copy.responsible,copy.batchFields.notes]} empty={copy.emptyActions}
        rows={data.actions.filter(action => action.batchId === selected.id).map(action => ({
          id:action.id,cells:[action.action+" · "+dateTime.format(action.createdAt),people.get(action.actorId) ?? "—",action.notes],
        }))} />
      {!selected.closedAt && <form action={save} className="module-form">
        <input type="hidden" name="action" value="disposition" /><input type="hidden" name="id" value={selected.id} />
        <Field name="kind" label={copy.lastAction}><select name="kind" required defaultValue="">
          <option value="" disabled>—</option>{dispositions.map(kind => <option key={kind}>{kind}</option>)}
        </select></Field>
        <Field name="notes" label={copy.batchFields.notes} optional /><button className="button">{copy.disposition}</button>
      </form>}
    </section>}
    {products.size > 0 && !selected?.closedAt && <EditPanel title={selected ? copy.editBatch : copy.newBatch} action="batch" save={save} editing={selected?.id} back={path} button={copy.newBatch}>
      <Field name="productId" label={copy.product}><select name="productId" required defaultValue={selected?.productId ?? ""}>
        <option value="" disabled>—</option>{data.products.map(product => <option key={product.id} value={product.id}>{product.name} · {product.category}</option>)}
      </select></Field>
      {Object.entries(copy.batchFields).map(([name,label]) => <Field key={name} name={name} label={label}
        value={selected?.[name as keyof typeof copy.batchFields] ?? ""} optional={name !== "code"} />)}
      <Field name="manufacturedOn" label={copy.manufactured} type="date" optional value={selected?.manufacturedOn ?? ""} />
      <Field name="expiryDate" label={copy.date} type="date" value={selected?.expiryDate} />
      <Field name="responsibleId" label={copy.responsible}><select name="responsibleId" defaultValue={selected?.responsibleId ?? ""}>
        <option value="">{copy.unassigned}</option>{Array.from(people,([key,name]) => <option key={key} value={key}>{name}</option>)}
      </select></Field>
      <Field name="alertDays" label={copy.alerts} optional value={selected?.alertDays?.join(", ") ?? ""} />
      <Field name="customFields" label={copy.customFields}><textarea name="customFields" maxLength={1000}
        defaultValue={selected?.customFields ?? ""} rows={3} /></Field>
      <small>{copy.reference} {defaultAlertDays.join(", ")} dias por padrão.</small>
    </EditPanel>}
    <EditPanel id="produto" title={editingProduct ? copy.editProduct : copy.newProduct} action="product" save={save} editing={editingProduct?.id} back={path} button={copy.newProduct}>
      {Object.entries(copy.productFields).map(([name,label]) => <Field key={name} name={name} label={label}
        value={editingProduct?.[name as keyof typeof copy.productFields] ?? ""} optional={name !== "name" && name !== "category"} />)}
      <Field name="customFields" label={copy.customFields}><textarea name="customFields" maxLength={1000}
        defaultValue={editingProduct?.customFields ?? ""} rows={3} /></Field>
    </EditPanel>
    <section className="card panel"><h2>{copy.products}</h2>
      <DataTable headers={[copy.product,copy.productFields.category,copy.open]} empty={copy.noProducts}
        rows={data.products.map(product => ({id:product.id,cells:[product.name,product.category,
          <Link key="edit" href={path+"?produto="+product.id+"#produto"}>{copy.open}</Link>]}))} />
    </section>
  </>;
}
