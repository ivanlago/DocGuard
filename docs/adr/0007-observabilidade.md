# Observabilidade: health real, log JSON e Sentry opcional sem SDK

O `/api/health` deixou de responder "ok" fixo: ele executa `select 1` no
banco com teto de 2 segundos e responde apenas `{status:"ok"}` (200) ou
`{status:"degraded"}` (503), sem autenticação e sem nenhum detalhe de
infraestrutura. O motivo da falha vai só para o log.

Logs são linhas JSON (`services/logger.ts`) no stdout/stderr, coletadas pela
Vercel e buscáveis por `event`/`level`. Eventos cobrem webhook da Stripe
(recebido/processado/duplicado/ignorado/rejeitado/falha), job diário
(início/fim com contagens/falha por canal), envios de e-mail pelo Resend
(sucesso/falha/adiado/desligado), cobrança (checkout/portal/desvio) e erros
de requisição via `instrumentation.ts` (`onRequestError`, caminho sem query
string). Contexto permitido: rota, organização, contagens, durações, status
do provedor e id de evento da Stripe. Nunca segredos, tokens, URLs de sessão
(Checkout/Portal/convite/acesso) nem e-mails completos — o logger ainda
redige chaves sensíveis e mascara e-mails como rede de segurança. Erros são
serializados sem stack (nome, mensagem sanitizada, código e digest, que a
página de erro mostra ao usuário para correlação).

Sentry é opcional e sem SDK: se `SENTRY_DSN` existir, eventos de nível
`error` são enviados ao endpoint de envelope do Sentry com um `fetch`
simples (timeout de 2s, nunca lança, chamador pode aguardar). Sem a
variável, nada acontece. Não instalamos `@sentry/nextjs` agora porque ainda
não há conta/DSN: o SDK traria build plugin, source maps e instrumentação
de cliente que só fazem sentido com a conta criada e validados em produção.
O hook atual cobre erros de servidor, que são os críticos (webhook, job,
e-mail, billing); ao criar a conta, validar com um erro de teste e decidir
entre manter o envelope ou adotar o SDK oficial para stack traces e
breadcrumbs. O passo a passo está em `docs/runbook-producao.md`.
