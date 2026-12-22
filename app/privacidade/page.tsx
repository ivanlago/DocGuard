import { legalMetadata } from "../../i18n/metadata";
import { LegalPage } from "../public/legal-page";

export const metadata = legalMetadata("pt-BR", "privacy");

export default function PrivacyPage() {
  return <LegalPage locale="pt-BR" doc="privacy" />;
}
