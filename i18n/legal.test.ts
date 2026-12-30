import { describe, expect, it } from "vitest";
import { legalDictionaries, legalPaths, type LegalDocId, type LegalSegment } from "./legal";
import { hreflangAlternates, localizedPath } from "./locales";

const docs = Object.keys(legalPaths) as LegalDocId[];

/** Forma de um segmento: tipo + destino do link, sem o texto. */
function segmentShape(segment: LegalSegment): string {
  if (typeof segment === "string") return "text";
  if ("strong" in segment) return "strong";
  if ("id" in segment) return `link:${segment.id}`;
  return "email";
}

function segmentText(segment: LegalSegment): string {
  if (typeof segment === "string") return segment;
  if ("strong" in segment) return segment.strong;
  if ("id" in segment) return segment.text;
  return segment.emailSubject;
}

/** Assinatura estrutural do documento: blocos, itens e segmentos na ordem. */
function docShape(locale: "pt-BR" | "en" | "es", doc: LegalDocId): string[] {
  return legalDictionaries[locale][doc].blocks.map((block) => {
    if ("h2" in block) return "h2";
    if ("p" in block) return `p[${block.p.map(segmentShape).join(",")}]`;
    const kind = "ul" in block ? "ul" : "ol";
    const items = "ul" in block ? block.ul : block.ol;
    return `${kind}[${items.map((item) => item.map(segmentShape).join(",")).join(";")}]`;
  });
}

function docText(locale: "pt-BR" | "en" | "es", doc: LegalDocId): string {
  const copy = legalDictionaries[locale][doc];
  const parts = [copy.metaTitle, copy.metaDescription, copy.heading, copy.updatedLabel, copy.updatedDate];
  for (const block of copy.blocks) {
    if ("h2" in block) parts.push(block.h2);
    else if ("p" in block) parts.push(...block.p.map(segmentText));
    else {
      const items = "ul" in block ? block.ul : block.ol;
      for (const item of items) parts.push(...item.map(segmentText));
    }
  }
  return parts.join("\n");
}

const placeholderCount = (text: string) =>
  (text.match(/\[(PREENCHER|TO COMPLETE|COMPLETAR):/g) ?? []).length;

describe("textos legais en/es", () => {
  it.each(docs)("%s: en/es têm a mesma estrutura de blocos e segmentos do pt-BR", (doc) => {
    const pt = docShape("pt-BR", doc);
    expect(docShape("en", doc)).toEqual(pt);
    expect(docShape("es", doc)).toEqual(pt);
  });

  it.each(docs)("%s: placeholders legais visíveis e em igual número nos três idiomas", (doc) => {
    const pt = placeholderCount(docText("pt-BR", doc));
    expect(pt).toBeGreaterThan(0);
    expect(placeholderCount(docText("en", doc))).toBe(pt);
    expect(placeholderCount(docText("es", doc))).toBe(pt);
    // O marcador em português não vaza para en/es.
    expect(docText("en", doc)).not.toContain("[PREENCHER");
    expect(docText("es", doc)).not.toContain("[PREENCHER");
  });

  it("preços, limites e prazos dos Termos são os mesmos nos três idiomas", () => {
    const expected: Record<string, string[]> = {
      "pt-BR": ["49,90", "149,90", "399,90", "200 documentos", "1.000 documentos", "5.000 documentos", "empresa adicional a R$ 19,90", "14 dias", "carência de 7 dias", "12 meses"],
      en: ["49.90", "149.90", "399.90", "200 documents", "1,000 documents", "5,000 documents", "14-day", "7-day grace", "12 months"],
      es: ["49,90", "149,90", "399,90", "200 documentos", "1.000 documentos", "5.000 documentos", "empresa adicional a US$ 5", "14 días", "gracia de 7 días", "12 meses"],
    };
    for (const locale of ["pt-BR", "en", "es"] as const) {
      const text = docText(locale, "terms");
      for (const fragment of expected[locale]) expect(text, `${locale}: ${fragment}`).toContain(fragment);
      for (const price of ["US$ 12", "US$ 39", "US$ 99", "€ 12", "€ 39", "€ 99"]) {
        // EN escreve US$12 sem espaço; o valor é o mesmo.
        expect(text.replace(/\s/g, ""), `${locale}: ${price}`).toContain(price.replace(/\s/g, ""));
      }
    }
  });

  it("prazos de exclusão e retenção iguais nos três idiomas", () => {
    expect(docText("pt-BR", "dataDeletion")).toContain("5 dias úteis");
    expect(docText("en", "dataDeletion")).toContain("5 business days");
    expect(docText("es", "dataDeletion")).toContain("5 días hábiles");
    expect(docText("pt-BR", "dataDeletion")).toContain("15 dias corridos");
    expect(docText("en", "dataDeletion")).toContain("15 calendar days");
    expect(docText("es", "dataDeletion")).toContain("15 días corridos");
    for (const locale of ["pt-BR", "en", "es"] as const) {
      expect(docText(locale, "privacy")).toContain("15");
      expect(docText(locale, "privacy")).toContain("LGPD");
    }
  });

  it("rotas legais localizadas mantêm o slug e têm hreflang completo", () => {
    for (const doc of docs) {
      const path = legalPaths[doc];
      expect(localizedPath("pt-BR", path)).toBe(path);
      expect(localizedPath("en", path)).toBe(`/en${path}`);
      expect(localizedPath("es", path)).toBe(`/es${path}`);
      expect(hreflangAlternates(path)).toEqual({
        "pt-BR": path,
        en: `/en${path}`,
        es: `/es${path}`,
        "x-default": `/en${path}`,
      });
    }
  });
});
