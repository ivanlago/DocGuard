import { AccessForm } from "../public/access-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Entrar" };

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return <AccessForm mode="login" error={error} />;
}
