"use client";

// Última linha de defesa: substitui o layout raiz quando ele próprio falha,
// por isso define <html>/<body> e estilos inline (sem globals.css). Mesmo
// cuidado do app/error.tsx: nada de mensagem técnica ou stack para o usuário.
export default function GlobalError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <html lang="pt-BR">
      <body
        style={{
          margin: 0,
          background: "#f8fafc",
          color: "#0b172a",
          font: "16px/1.55 system-ui, sans-serif",
        }}
      >
        <title>Expirion — algo deu errado</title>
        <main style={{ maxWidth: 560, margin: "0 auto", padding: "72px 20px", textAlign: "center" }}>
          <h1 style={{ fontSize: "1.8rem", marginBottom: 12 }}>Algo deu errado por aqui</h1>
          <p style={{ color: "#53647b", marginBottom: 24 }}>
            Tivemos um problema inesperado ao carregar o Expirion. Seus dados estão
            salvos — tente de novo em alguns instantes.
          </p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => retry()}
              style={{
                background: "#0f766e",
                color: "#fff",
                border: 0,
                borderRadius: 10,
                padding: "10px 16px",
                fontWeight: 650,
                cursor: "pointer",
                font: "inherit",
              }}
            >
              Tentar novamente
            </button>
            {/* Âncora comum de propósito: global-error não pode depender do roteador. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/"
              style={{
                background: "#0b172a",
                color: "#fff",
                borderRadius: 10,
                padding: "10px 16px",
                fontWeight: 650,
                textDecoration: "none",
              }}
            >
              Voltar para a página inicial
            </a>
          </div>
          {error.digest ? (
            <p style={{ color: "#53647b", fontSize: ".85rem", marginTop: 28 }}>
              Código do erro para o suporte: <code>{error.digest}</code>
            </p>
          ) : null}
        </main>
      </body>
    </html>
  );
}
