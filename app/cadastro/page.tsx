import { AccessForm } from "../public/access-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Criar conta" };

export default async function Cadastro({ searchParams }: { searchParams: Promise<{ plano?: string; error?: string }> }) {
  const { plano, error } = await searchParams;
  return <AccessForm mode="cadastro" planId={plano} error={error} />;
}
