"use client";

import { useState } from "react";
import { labelReading, type LabelReading } from "../../../domain/label-reading";
import { fillCopy, getSectionsCopy } from "../../../i18n/sections";
import type { Locale } from "../../../i18n/locales";

export function LabelReview({endpoint, locale = "pt-BR"}:{endpoint:string; locale?:Locale}) {
  const copy = getSectionsCopy(locale).labelReview;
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
    <summary>{copy.title}</summary>
    <p>{copy.help}</p>
    <button type="button" className="quiet-button" onClick={read} disabled={busy || !!result}>{busy ? copy.reading : copy.read}</button>
    {failed && <p role="alert">{copy.unavailable}</p>}
    {result && <div aria-live="polite">
      <p>{copy.sourceFile} · {result.source}</p>
      <dl>{(Object.keys(copy.fields) as (keyof LabelReading)[]).map(key => {
        const {value,confidence} = result.reading[key];
        return <div key={key}><dt>{copy.fields[key]}</dt><dd>{value ?? copy.notIdentified}{value && ` · ${fillCopy(copy.legibility, { confidence: copy.confidence[confidence] })}`}</dd></div>;
      })}</dl>
    </div>}
  </details>;
}
