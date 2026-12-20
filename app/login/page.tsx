import { AccessForm } from "../public/access-form";
import { safeReturnPath } from "../../domain/return-path";

export const dynamic = "force-dynamic";
export const metadata = { title: "Entrar" };

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string; retorno?: string }> }) {
  const { error, retorno } = await searchParams;
  return <AccessForm mode="login" error={error} returnTo={safeReturnPath(retorno)} />;
}
