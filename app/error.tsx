"use client";

import Link from "next/link";

// Página de erro amigável: nunca mostra mensagem técnica nem stack. O
// digest (quando existe) é o código que correlaciona com o log do servidor
// (evento request.error) e pode ser citado ao suporte sem vazar detalhe.
export default function ErrorPage({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <main style={{ maxWidth: 560, margin: "0 auto", padding: "72px 20px", textAlign: "center" }}>
      <h1 style={{ fontSize: "1.8rem", marginBottom: 12 }}>Algo deu errado por aqui</h1>
      <p style={{ color: "var(--muted)", marginBottom: 24 }}>
        Tivemos um problema inesperado ao carregar esta página. Seus dados estão
        salvos — tente de novo em alguns instantes.
      </p>
      <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
        <button type="button" className="button" onClick={() => retry()}>
          Tentar novamente
        </button>
        <Link className="button" href="/" style={{ background: "var(--navy)" }}>
          Voltar para a página inicial
        </Link>
      </div>
      {error.digest ? (
        <p style={{ color: "var(--muted)", fontSize: ".85rem", marginTop: 28 }}>
          Código do erro para o suporte: <code>{error.digest}</code>
        </p>
      ) : null}
    </main>
  );
}
