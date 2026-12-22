import { legalMetadata } from "../../i18n/metadata";
import { LegalPage } from "../public/legal-page";

export const metadata = legalMetadata("pt-BR", "dataDeletion");

export default function DataDeletionPage() {
  return <LegalPage locale="pt-BR" doc="dataDeletion" />;
}
