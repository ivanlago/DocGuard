"use client";

import { useState } from "react";
import { labelFields, labelReading, type LabelReading } from "../../../domain/label-reading";

export function LabelReview({endpoint}:{endpoint:string}) {
  const [result,setResult] = useState<{source:string;reading:LabelReading} | null>(null);
  const [busy,setBusy] = useState(false);
  const [failed,setFailed] = useState(false);
  async function read() {
    setBusy(true);
    setFailed(false);
    try {
      const response = await fetch(endpoint,{method:"POST",body:"review-label"});
      if (!response.ok) throw new Error();
      const data = await response.json();
      setResult({source:data.source,reading:labelReading.parse(data.reading)});
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  return <details>
    <summary>Leitura assistida de rótulo</summary>
    <p>A imagem será enviada à OpenAI para leitura. Confira as sugestões com o rótulo original antes de copiar os dados para o cadastro.</p>
    <button type="button" className="quiet-button" onClick={read} disabled={busy || !!result}>{busy ? "Lendo rótulo…" : "Ler imagem"}</button>
    {failed && <p role="alert">A leitura está indisponível. Você pode preencher o cadastro manualmente.</p>}
    {result && <div aria-live="polite">
      <p>Arquivo de origem · {result.source}</p>
      <dl>{(Object.keys(labelFields) as (keyof LabelReading)[]).map(key => {
        const {value,confidence} = result.reading[key];
        return <div key={key}><dt>{labelFields[key]}</dt><dd>{value ?? "Não identificado"}{value && ` · Legibilidade estimada ${confidence}`}</dd></div>;
      })}</dl>
    </div>}
  </details>;
}
