import Link from "next/link";
import type { ReactNode } from "react";
import type { Locale } from "../../../i18n/locales";
import { workspaceCopyFor } from "../../../i18n/workspace";

export function DataTable({ headers, rows, empty }: { headers: string[]; rows: { id: string; cells: ReactNode[] }[]; empty: string }) {
  if (!rows.length) return <p className="muted">{empty}</p>;
  return <div className="table-scroll"><table><thead><tr>{headers.map((label) => <th key={label} scope="col">{label}</th>)}</tr></thead>
    <tbody>{rows.map(({ id, cells }) => <tr key={id}>{cells.map((cell, index) => index === 0
      ? <th key={index} scope="row">{cell}</th> : <td key={index}>{cell}</td>)}</tr>)}</tbody>
  </table></div>;
}

export function Field({ name, label, type = "text", optional, value, children }: {
  name: string; label: string; type?: string; optional?: boolean; value?: string | number; children?: ReactNode;
}) {
  return <label className="module-field"><span>{label}</span>{children ??
    <input name={name} type={type} required={!optional} defaultValue={value} maxLength={type === "text" ? 160 : undefined}
      min={type === "number" ? 0 : undefined} max={type === "number" ? 3650 : undefined} />}</label>;
}

export function EditPanel({ title, action, save, children, id = "editor", button, editing, back, locale = "pt-BR" }: {
  title: string; action: string; save: (form: FormData) => Promise<void>; children: ReactNode; id?: string; button?: string; editing?: string; back?: string;
  /** Idioma dos rótulos padrão (salvar/cancelar); sem ele, pt-BR. */
  locale?: Locale;
}) {
  const copy = workspaceCopyFor(locale).fields;
  return <section className="card panel" id={id}><h2>{title}</h2>
    <form key={editing ?? "new"} action={save} className="module-form">
      <input type="hidden" name="action" value={action} />
      {editing && <input type="hidden" name="id" value={editing} />}
      <div className="module-fields">{children}</div>
      <div className="record-actions">
        <button className="button" type="submit">{editing ? copy.saveChanges : (button ?? copy.save)}</button>
        {editing && back && <Link className="quiet-button" href={back}>{copy.cancelEdit}</Link>}
      </div>
    </form>
  </section>;
}

export function RecordAction({ save, action, id, label }: {
  save: (form: FormData) => Promise<void>; action: string; id: string; label: string;
}) {
  return <form action={save}><input type="hidden" name="action" value={action} /><input type="hidden" name="id" value={id} />
    <button className="quiet-button" type="submit">{label}</button></form>;
}

/** Data civil (AAAA-MM-DD) formatada no idioma; sem idioma, pt-BR. */
export const civilDate = (value: string | null, locale: Locale = "pt-BR") =>
  value
    ? new Intl.DateTimeFormat(locale, { dateStyle: "short", timeZone: "UTC" }).format(
        new Date(`${value}T12:00:00Z`),
      )
    : "—";
