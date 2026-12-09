import Link from "next/link";

export default function AccessRequested() {
  return <main className="wrap section"><div className="card access">
    <h1>Confira seu e-mail</h1>
    <p>Use o link de acesso enviado para continuar. Ele expira em 15 minutos.</p>
    <Link href="/login">Voltar para o login</Link>
  </div></main>;
}
