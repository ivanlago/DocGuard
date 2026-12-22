import Link from "next/link";
import {
  getLegalCopy,
  legalPaths,
  type LegalBlock,
  type LegalDocId,
  type LegalSegment,
} from "../../i18n/legal";
import { localizedPath, type Locale } from "../../i18n/locales";
import { PublicHeader } from "./header";

/** Endereço único de contato legal/suporte, igual nos três idiomas. */
const contactEmail = "contato@expirion.cloud";

function Segments({ locale, segments }: { locale: Locale; segments: readonly LegalSegment[] }) {
  return (
    <>
      {segments.map((segment, index) => {
        if (typeof segment === "string") return segment;
        if ("strong" in segment) return <strong key={index}>{segment.strong}</strong>;
        if ("id" in segment) {
          return (
            <Link key={index} href={localizedPath(locale, legalPaths[segment.id])}>
              {segment.text}
            </Link>
          );
        }
        return (
          <a
            key={index}
            href={`mailto:${contactEmail}?subject=${encodeURIComponent(segment.emailSubject)}`}
          >
            {contactEmail}
          </a>
        );
      })}
    </>
  );
}

function Block({ locale, block }: { locale: Locale; block: LegalBlock }) {
  if ("h2" in block) return <h2>{block.h2}</h2>;
  if ("p" in block) {
    return (
      <p>
        <Segments locale={locale} segments={block.p} />
      </p>
    );
  }
  const items = "ul" in block ? block.ul : block.ol;
  const list = items.map((item, index) => (
    <li key={index}>
      <Segments locale={locale} segments={item} />
    </li>
  ));
  return "ul" in block ? <ul>{list}</ul> : <ol>{list}</ol>;
}

/**
 * Página legal (Termos/Privacidade/Exclusão de dados) nos três idiomas a
 * partir do dicionário tipado em i18n/legal.ts. O header traz o seletor de
 * idioma apontando para a mesma página no outro locale.
 */
export function LegalPage({ locale, doc }: { locale: Locale; doc: LegalDocId }) {
  const copy = getLegalCopy(locale)[doc];
  return (
    <>
      <PublicHeader locale={locale} path={legalPaths[doc]} />
      <main className="wrap section legal-page">
        <h1>{copy.heading}</h1>
        <p>
          <strong>{copy.updatedLabel}</strong> {copy.updatedDate}
        </p>
        {copy.blocks.map((block, index) => (
          <Block key={index} locale={locale} block={block} />
        ))}
      </main>
    </>
  );
}
