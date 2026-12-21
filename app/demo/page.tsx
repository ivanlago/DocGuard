import { DemoPage } from "../public/demo-page";

export const metadata = { title: "Demonstração", robots: { index: false, follow: false } };

export default function Demo({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[]; status?: string | string[] }>;
}) {
  return <DemoPage locale="pt-BR" searchParams={searchParams} />;
}
