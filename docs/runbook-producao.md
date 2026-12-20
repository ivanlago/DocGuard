# Runbook de produção — Expirion

Operação do Expirion em produção (Vercel + Neon + Stripe + Resend). Decisão
de observabilidade no [ADR 0007](adr/0007-observabilidade.md). Regra geral:
diagnóstico começa pelo log estruturado (JSON, buscável por `event`), nunca
por tentativa e erro em produção; segredo nenhum é colado em log, chat ou
issue.

## O que monitorar

| Sinal | Onde | Saudável | Alerta quando |
| --- | --- | --- | --- |
| Health | `GET https://expirion.cloud/api/health` (monitor externo, ex.: UptimeRobot/Better Stack, a cada 1–5 min) | `200 {"status":"ok"}` | `503 {"status":"degraded"}` ou timeout — banco inacessível ou deploy quebrado |
| Erros de requisição | Vercel → projeto → Logs, filtrar `"event":"request.error"` (e Sentry, se `SENTRY_DSN` ativa) | zero ou esporádicos | repetição na mesma `routePath`, ou qualquer um logo após deploy |
| Webhook Stripe | Stripe → Developers → Webhooks → endpoint `/api/webhooks/stripe` (entregas) + logs `stripe.webhook_*` | entregas 200; `stripe.webhook_processed` por evento | entregas falhando, `stripe.webhook_failed`, `stripe.webhook_ignored` (evento sem organização) |
| Job diário | Vercel → Cron Jobs + logs `job.daily_completed` | um `job.daily_completed` por dia (~12h UTC) com contagens | ausência do evento do dia, `job.daily_failed`/`job.daily_channel_failed` |
| E-mail (Resend) | Resend → Emails/Logs + logs `email.*` | `*_sent` nos envios; bounce/complaint baixos | `email.*_failed`, `*_disabled` inesperado, domínio não verificado |
| Banco (Neon) | Neon → Monitoring (conexões, CPU, armazenamento) | conexões folgadas, sem erro de pool (`db.pool_idle_error`) | saturação de conexões, `db.health_check_failed` |
| Cobrança | Logs `billing.*` + Stripe → Billing | `billing.checkout_created`/`portal_created` | `billing.*_unavailable` (configuração), `billing.checkout_failed` |

### Catálogo de eventos de log

- Saúde/banco: `health.ok` (debug), `health.degraded`, `db.health_check_failed`, `db.pool_idle_error`.
- Requisição: `request.error` (com `digest` — o mesmo código que a página de erro mostra ao usuário).
- Stripe: `stripe.webhook_received`, `_processed`, `_duplicate` (reenvio idempotente, normal), `_ignored` (sem organização — investigar), `_rejected` (assinatura/segredo), `_failed` (500, a Stripe reenvia).
- Job: `job.daily_started`, `_completed` (contagens: `created`, `emailed`, `webhooks`, `documentsCreated`, `documentsEmailed`), `_channel_failed`, `_failed`, `_rejected` (401 — `CRON_SECRET` divergente).
- E-mail: `email.document_notices_*`, `email.batch_notice_*`, `email.invitation_*`, `email.access_link_*`, `email.access_code_*` — sufixos `sent`, `failed` (definitivo), `deferred` (5xx/429/rede, tenta no próximo job), `disabled` (flag desligada ou Resend não configurado). `providerStatus` é o HTTP do Resend.
- Cobrança: `billing.checkout_created`, `checkout_diverted` (já assinante → portal), `checkout_failed`, `portal_created`, `checkout_unavailable`/`portal_unavailable` (configuração Stripe).
- Webhook de lotes: `webhook.batch_notice_sent`/`_deferred`.

Logs nunca contêm e-mail completo, token, segredo nem URL de sessão; se algo
assim aparecer, tratar como incidente de vazamento (rotacionar o segredo).

## Checklist de produção

### Variáveis (Vercel → Settings → Environment Variables, Production)

- [ ] Banco: `DATABASE_URL` (pool, papel de runtime), sem `DATABASE_URL_DIRECT` no runtime (migração é manual, fora da Vercel).
- [ ] Auth: `AUTH_URL=https://expirion.cloud`, `AUTH_SECRET` exclusivo de produção, provedores OAuth configurados (`AUTH_GOOGLE_*` etc.), `EMAIL_CODE_ENABLED` conforme o fluxo ativo.
- [ ] E-mail: `RESEND_API_KEY` (só envio), `EMAIL_FROM` em domínio verificado no Resend (SPF/DKIM ok), `DOCUMENT_ALERT_EMAIL_ENABLED=true`, `PRODUCT_ALERT_EMAIL_ENABLED` conforme o módulo.
- [ ] Stripe live: `STRIPE_SECRET_KEY` (`sk_live_`), `STRIPE_WEBHOOK_SECRET` do endpoint live, os nove `STRIPE_PRICE_*` (Starter/Pro/Business × BRL/USD/EUR) apontando para preços live.
- [ ] Cron: `CRON_SECRET` definido (a Vercel envia `Authorization: Bearer` automaticamente).
- [ ] Observabilidade: `SENTRY_DSN` (opcional; sem ela, só log JSON), `LOG_LEVEL` ausente ou `info`.
- [ ] MFA/passkeys: `MFA_ENCRYPTION_KEY`, `MFA_REQUIRED`, `PASSKEYS_ENABLED` coerentes com as migrações aplicadas.
- [ ] Nenhuma variável de teste (`sk_test_`, preço de teste, banco de dev) em Production; Preview sem acesso ao banco de produção.

### Banco e permissões do papel de runtime

- [ ] Migrações aplicadas **antes** do deploy que as usa; GRANTs do papel de runtime (`docguard_prod_runtime`, sem DDL) conferidos a cada migração nova. Resumo das recentes:
  - `0014`: `SELECT, INSERT, UPDATE` em `document_notices`; `UPDATE` em `organizations.document_alerts_enabled`, `organizations.document_alert_days`, `documents.responsible_id`.
  - `0015`: `SELECT, INSERT, UPDATE` em `subscriptions` e `billing_events`; `UPDATE` em `organizations.selected_plan`.
  - `0016`: `SELECT, INSERT, UPDATE` em `invitations`; `DELETE` em `memberships`; `UPDATE` em `documents.responsible_id` e `monitored_batches.responsible_id`.
  - (Se os GRANTs forem por tabela, as colunas novas já estão cobertas; confirmar com `\z tabela` ou `information_schema.role_table_grants`.)
- [ ] Histórico do Drizzle íntegro (ver seção própria abaixo) antes de qualquer `pnpm db:migrate` apontando para produção.
- [ ] Backup/restore testado: Neon mantém histórico (PITR/branches). Ensaio periódico (trimestral e antes de migração destrutiva): criar branch a partir de um ponto no tempo, conferir contagens de tabelas-chave (`organizations`, `documents`, `subscriptions`) na branch, apagar a branch. Nunca restaurar por cima da produção sem decisão explícita. Anotar data e resultado do ensaio no `PLAN.md`.

### Registro das migrações 0014/0015/0016 no histórico do Drizzle

A `0014` foi aplicada em produção colando o SQL no Editor SQL do Neon
(roteiro original em `~/workspace/proactivity/expirion-0014-registro-drizzle.md`),
então pode faltar o registro em `drizzle.__drizzle_migrations`; o mesmo
vale para `0015`/`0016` se tiverem sido aplicadas do mesmo jeito. Sem o
registro, o próximo `db:migrate` tenta reaplicar e falha. Fazer no Editor
SQL do Neon, branch de produção, banco `docguard_prod`, **antes** do
próximo migrate:

1. Verificar o estado (histórico existe? objetos das migrações existem?):

   ```sql
   SELECT to_regclass('drizzle.__drizzle_migrations') AS tabela_historico;
   SELECT id, hash, created_at FROM drizzle.__drizzle_migrations
   ORDER BY created_at DESC LIMIT 5;
   SELECT to_regclass('public.document_notices') AS t0014,
          to_regclass('public.subscriptions') AS t0015,
          to_regclass('public.invitations') AS t0016;
   ```

   Se `tabela_historico` for nulo, parar: produção nunca rodou migrate pelo
   Drizzle e o histórico inteiro precisa ser pensado, não só estas três.
   Só registrar migração cujo objeto já existe (tabela não nula acima).

2. Registrar as que faltarem, **nesta ordem** (0014 → 0015 → 0016). Os
   valores são o `when` de `drizzle/meta/_journal.json` e o SHA-256 do
   arquivo SQL, como o Drizzle calcula. O `WHERE NOT EXISTS` torna cada
   comando idempotente:

   ```sql
   INSERT INTO drizzle.__drizzle_migrations (hash, created_at)
   SELECT 'a1e94fc750f291e9e13c68772c4653b6019bc8c38ab8ec0d148bf42ccf599a6f', 1797696610863
   WHERE NOT EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations WHERE created_at >= 1797696610863);

   INSERT INTO drizzle.__drizzle_migrations (hash, created_at)
   SELECT '0405eb0125ff9e451fc7d5d6c55f6b90083a516cc28784bd00141c31a0c535cf', 1797708859717
   WHERE NOT EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations WHERE created_at >= 1797708859717);

   INSERT INTO drizzle.__drizzle_migrations (hash, created_at)
   SELECT 'dd9d196d103a75431cd511e417172b360c98905ec4dfeedb55e9ff9134d2ac05', 1797728327757
   WHERE NOT EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations WHERE created_at >= 1797728327757);
   ```

   Atenção: se uma migração mais nova já estiver registrada, o guarda
   `created_at >=` impede inserir as antigas fora de ordem — nesse caso o
   `db:migrate` já não reaplica nada (ele compara pelo `created_at` mais
   recente) e nada precisa ser feito.

3. Confirmar: a consulta do passo 1 deve mostrar `created_at` máximo
   `1797728327757`. A partir daí o migrate aplica só migrações novas.

### Sentry (quando houver conta)

1. Criar projeto Node no Sentry, copiar a DSN para `SENTRY_DSN` em Production na Vercel e redeployar. O log `observability.sentry_enabled` confirma a ativação (a DSN nunca é logada).
2. Validar: provocar um erro controlado (ex.: webhook de teste com banco pausado não — preferir um deploy Preview com a DSN e uma rota que falhe) e conferir o evento no Sentry com `tags.event`.
3. Se o volume/stack trace fizer falta, avaliar o SDK oficial (`@sentry/nextjs`) — decisão registrada no ADR 0007.

## Procedimentos de incidente

### Webhook da Stripe falhando

1. Stripe → Webhooks → endpoint: ver status das entregas e o erro retornado (400 = assinatura/segredo; 503 = Stripe não configurada; 500 = falha ao processar).
2. Logs da Vercel por `stripe.webhook_`: `_rejected` com `reason=invalid_signature` → `STRIPE_WEBHOOK_SECRET` divergente do endpoint (live × teste é o erro clássico); `_failed` → ler `error.name/message` (banco fora? GRANT faltando em `subscriptions`/`billing_events`?).
3. Corrigir a causa e usar **Resend** na entrega que falhou na Stripe — a idempotência por `event_id` torna o reenvio seguro (`stripe.webhook_duplicate` se já processado). A Stripe também reenvia sozinha por alguns dias; não deixar acumular.
4. `stripe.webhook_ignored` repetido: evento chegou sem organização identificável (metadata/customer sem vínculo) — conferir se o Checkout foi criado por este app/ambiente antes de qualquer ajuste manual em `subscriptions`.

### Job diário não rodou

1. Procurar `job.daily_completed` do dia nos logs. Ausente: Vercel → Cron Jobs (execuções e erro); `job.daily_rejected` indica `CRON_SECRET` ausente/divergente; `job.daily_failed` traz o erro (banco, GRANT, etc.).
2. Alertas não se perdem: o registro é idempotente por faixa e os envios pendentes são retomados no próximo job (e-mail de documento/lote expira em 20h, webhook de lote em 72h). Se a janela importar, disparar manualmente: `curl -H "Authorization: Bearer $CRON_SECRET" https://expirion.cloud/api/jobs/lotes` (segredo só no terminal, nunca em log/chat) e conferir as contagens da resposta e o `job.daily_completed`.
3. `job.daily_channel_failed` isolado: o canal citado falhou mas os demais rodaram; tratar pela causa (geralmente Resend/webhook do cliente) e deixar o próximo job retomar os pendentes.

### E-mail não sai

1. Logs por `email.`: `*_disabled` → flag desligada (`DOCUMENT_ALERT_EMAIL_ENABLED`/`PRODUCT_ALERT_EMAIL_ENABLED`) ou `RESEND_API_KEY`/`EMAIL_FROM`/`AUTH_URL` faltando; `*_failed` com `providerStatus` 4xx → chave inválida, remetente/domínio não verificado no Resend; `*_deferred` 5xx/429 → instabilidade/limite do Resend, retoma no próximo job.
2. Resend → Emails: conferir aceitação, bounce e complaint do destinatário; domínio em Resend → Domains (SPF/DKIM). "Aceito pelo Resend" não é "entregue": bounce aparece lá, não no log do app.
3. Convite/código/link são síncronos: `email.invitation_failed`, `email.access_code_failed`, `email.access_link_failed` aparecem na hora da ação; convite pode ser reenviado pela tela Equipe depois de corrigir a causa.

### Página logada quebrada pós-deploy/migração

1. `GET /api/health`: degradado → banco (Neon fora, `DATABASE_URL` errada, pool). Ok → erro de código/schema.
2. Logs `request.error` na `routePath` afetada; o `digest` bate com o código que o usuário vê na página de erro. Causa clássica: deploy antes da migração ou GRANT faltando para o papel de runtime (erro de permissão/coluna inexistente na mensagem).
3. Correção rápida: aplicar a migração/GRANT que faltou **ou** rollback do deploy na Vercel (Deployments → deploy anterior → Promote), nessa ordem de preferência se a migração for aditiva. Não reverter migração destrutiva sem ensaio em branch do Neon.
4. Confirmar: health ok, login de teste abre o workspace, `request.error` para de repetir. Registrar causa e correção no `PLAN.md`.
