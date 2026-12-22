import { legalMetadata } from "../../i18n/metadata";
import { LegalPage } from "../public/legal-page";

export const metadata = legalMetadata("pt-BR", "terms");

export default function TermsPage() {
  return <LegalPage locale="pt-BR" doc="terms" />;
}
