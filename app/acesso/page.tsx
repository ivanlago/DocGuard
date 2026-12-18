import Link from "next/link";

export default async function AccessRequested({ searchParams }: {
  searchParams: Promise<{ provider?: string | string[] }>;
}) {
  const { provider } = await searchParams;
  const signup = provider === "resend-cadastro";
  return <main className="wrap section"><div className="card access">
    <h1>Confira seu e-mail</h1>
    {signup ? <>
      <p>Se este for seu primeiro cadastro, você receberá um link de confirmação válido por 15 minutos.</p>
      <p>Já tem conta no Expirion? Acesse a tela de login para solicitar um link de acesso.</p>
      <div className="workspace-actions">
        <Link className="button" href="/login">Ir para o login</Link>
        <Link href="/cadastro">Corrigir meu e-mail</Link>
      </div>
    </> : <>
      <p>Se o endereço puder continuar nesta etapa, você receberá um link válido por 15 minutos.</p>
      <p>Está entrando pela primeira vez? <Link href="/cadastro">Crie sua conta</Link>.</p>
      <Link href="/login">Voltar para o login</Link>
    </>}
  </div></main>;
}
