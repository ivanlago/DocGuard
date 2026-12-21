import { pricingMetadata } from "../../i18n/metadata";
import { PricingPage } from "../public/pricing-page";

export const metadata = pricingMetadata("pt-BR");

export default function Pricing() {
  return <PricingPage locale="pt-BR" />;
}
