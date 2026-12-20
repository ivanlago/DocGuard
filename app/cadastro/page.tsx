import { AccessForm } from "../public/access-form";
import { safeReturnPath } from "../../domain/return-path";

export const dynamic = "force-dynamic";
export const metadata = { title: "Criar conta" };

export default async function Cadastro({ searchParams }: { searchParams: Promise<{ plano?: string; error?: string; retorno?: string }> }) {
  const { plano, error, retorno } = await searchParams;
  return <AccessForm mode="cadastro" planId={plano} error={error} returnTo={safeReturnPath(retorno)} />;
}
