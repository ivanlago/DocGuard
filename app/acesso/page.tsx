import Link from "next/link";

export default function AccessRequested() {
  return <main className="wrap section"><div className="card access">
    <h1>Confira seu e-mail</h1>
    <p>Se o endereço puder continuar nesta etapa, você receberá um link válido por 15 minutos.</p>
    <p>Está entrando pela primeira vez? <Link href="/cadastro">Crie sua conta</Link>.</p>
    <Link href="/login">Voltar para o login</Link>
  </div></main>;
}
