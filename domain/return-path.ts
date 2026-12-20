// Caminho de retorno pós-login aceito apenas para a tela de aceite de
// convite. Qualquer outro valor é ignorado, para o parâmetro nunca virar
// redirecionamento aberto.
export function safeReturnPath(value: string | undefined | null): string | undefined {
  return value && /^\/convite\/[A-Za-z0-9_-]{43}$/.test(value) ? value : undefined;
}
