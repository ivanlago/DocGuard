"use client";

import { useState } from "react";
import { readGs1Batch } from "../../../domain/gs1-batch";

export function Gs1Review() {
  const [code,setCode] = useState("");
  const reading = readGs1Batch(code);
  return <details className="card panel">
    <summary>Conferir código GS1 de produto ou lote</summary>
    <p>Cole os dados de um leitor GS1 DataMatrix ou o código impresso com parênteses. Confira o resultado no rótulo antes de preencher o cadastro.</p>
    <label className="module-field">
      <span>Código GS1</span>
      <textarea value={code} onChange={event => setCode(event.target.value)} maxLength={240} rows={2} />
    </label>
    <div aria-live="polite">
      {code.trim() && !reading && <p>Confira o código GS1. Este leitor aceita GTIN, lote, fabricação e validade.</p>}
      {reading && <dl>
        <dt>GTIN</dt><dd>{reading.gtin ?? "—"}</dd>
        <dt>Lote</dt><dd>{reading.batch ?? "—"}</dd>
        <dt>Fabricação</dt><dd>{reading.manufacture ?? "—"}</dd>
        <dt>Validade</dt><dd>{reading.expiry ?? "—"}</dd>
      </dl>}
    </div>
  </details>;
}
