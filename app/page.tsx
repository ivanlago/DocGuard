import { landingMetadata } from "../i18n/metadata";
import { LandingPage } from "./public/landing-page";

export const metadata = landingMetadata("pt-BR");

export default function Home() {
  return <LandingPage locale="pt-BR" />;
}
