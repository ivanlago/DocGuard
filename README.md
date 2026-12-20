# Expirion

Primeira entrega executável de um SaaS de gestão documental para a ISL Digital. A landing está em `/`. A demonstração em `/demo` permite consultar uma carteira fictícia, filtrar por situação e buscar por nome ou categoria. A data de referência foi fixada em 08/12/2026 para que os exemplos conservem os mesmos estados.

## Alertas de documentos

Em **Configurações → Alertas de documentos**, o proprietário ou administrador liga os alertas de vencimento de documentos e escolhe as faixas de antecedência (90, 60, 30, 15, 7, 1 e 0 dias; o padrão é 30, 15, 7, 1 e 0). Documentos vencidos também geram alerta. Cada documento pode ter um responsável pelos alertas (proprietário, administrador ou editor com e-mail verificado); sem responsável, o alerta vai ao proprietário ou a um administrador. O envio é um e-mail-resumo diário por destinatário, e o histórico recente fica na mesma tela de configurações. Editar a validade gera alertas para a nova data; arquivar o documento cancela os alertas pendentes.

Aplique a migração `0014_document_alerts` antes de publicar. Conceda ao papel de runtime `SELECT, INSERT, UPDATE` em `document_notices` e `UPDATE` nas colunas `document_alerts_enabled` e `document_alert_days` de `organizations` e em `responsible_id` de `documents` (se as permissões forem por tabela, as já concedidas cobrem as colunas novas). Para habilitar o envio, configure o remetente Resend (`RESEND_API_KEY` e `EMAIL_FROM`), `AUTH_URL` e `DOCUMENT_ALERT_EMAIL_ENABLED=true`. O agendamento diário existente de `/api/jobs/lotes` às 12h UTC (protegido por `CRON_SECRET`) também registra e envia os alertas de documentos; cada faixa é registrada uma única vez por documento e data de validade, e falhas de envio ficam no histórico.

## Assinatura e cobrança (Stripe)

Em **Configurações → Assinatura**, proprietário ou administrador vê plano, status e uso (documentos ativos e membros, incluindo convites pendentes) versus limite; somente o proprietário assina ou gerencia a assinatura. O pagamento é o Checkout hospedado da Stripe (cartão e boleto em BRL; cartão em USD/EUR) e a gestão (trocar cartão, faturas, cancelar, trocar de plano) é o Billing Portal — nenhum dado de cartão passa pelo Expirion. Preços: Starter R$ 49,90/US$ 12/€ 12, Pro R$ 149,90/US$ 39/€ 39, Business R$ 399,90/US$ 99/€ 99 por mês. Empresa nova começa com **trial de 14 dias sem cartão** (limites do Pro); o plano escolhido no cadastro fica persistido. Limites contam documentos **ativos** (arquivados não contam) e membros, com enforcement no servidor. Fatura vencida tem **carência de 7 dias**; depois, acesso somente leitura, sem apagar dados (arquivar continua permitido). Troca de plano e cancelamento valem no próximo ciclo, sem pró-rata — configure o Billing Portal na Stripe dessa forma. Empresas anteriores à cobrança, sem linha de assinatura, seguem sem limites até assinar. Quem já tem assinatura ativa não abre um segundo Checkout (a troca de plano é no Billing Portal), e a criação da sessão usa chave de idempotência para clique duplo não gerar cobrança duplicada.

Aplique a migração `0015_billing_subscriptions` antes de publicar e conceda ao papel de runtime `SELECT, INSERT, UPDATE` em `subscriptions` e `billing_events` (e `UPDATE` em `organizations.selected_plan`, se as permissões forem por coluna). Configure `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` e os nove `STRIPE_PRICE_*` (Starter/Pro/Business × BRL/USD/EUR) por ambiente — chaves e preços de teste no ambiente de teste, live só em produção. Cadastre o webhook `https://expirion.cloud/api/webhooks/stripe` com os eventos `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid` e `invoice.payment_failed`; a assinatura local é a fonte da verdade e cada evento é processado uma única vez (`billing_events`). Habilite cartão e boleto nos métodos de pagamento da conta Stripe.

## Equipe e papéis

Em **Configurações → Equipe**, proprietário ou administrador convida pessoas por e-mail com papel de **administrador** (conteúdo, configurações e equipe), **editor** (cria e edita documentos e lotes e pode ser responsável por alertas, com e-mail verificado) ou **visualizador** (somente leitura, com exportação). O convite expira em 7 dias, é de uso único e só pode ser aceito entrando ou criando conta com o e-mail convidado, em `/convite/[token]`; convite pendente conta no limite de membros do plano. Na mesma tela dá para reenviar (o link anterior morre), revogar, trocar papel e remover membros — remover revoga o acesso na hora e preserva o histórico. Somente o proprietário acessa a cobrança e pode transferir a propriedade para outro membro (ele vira administrador); administrador não altera nem remove o proprietário. Veja o [ADR de equipe e papéis](docs/adr/0006-equipe-convites-papeis.md).

Aplique a migração `0016_invitations` antes de publicar e conceda ao papel de runtime `SELECT, INSERT, UPDATE` em `invitations` e `DELETE` em `memberships` (remoção de membro), além de `UPDATE` em `documents.responsible_id` e `monitored_batches.responsible_id` se as permissões forem por coluna. O e-mail do convite usa o remetente Resend já configurado (`RESEND_API_KEY`, `EMAIL_FROM` e `AUTH_URL`); nenhuma variável nova é necessária.

## Desenvolvimento

O módulo **Validade de Produtos e Lotes** é ativado em **Configurações** pelo proprietário ou administrador. Cadastre um produto e depois associe seus lotes. Os vencimentos aparecem no módulo, no calendário e na visão geral. Use o relatório CSV para analisar os lotes por produto, categoria, unidade e responsável.

Execute as migrações até `0011_batch_notice_history` antes da publicação. Conceda ao papel de runtime `SELECT, INSERT, UPDATE` em `product_monitoring`, `monitored_products`, `monitored_batches`, `monitored_product_categories` e `monitoring_files`, e `SELECT, INSERT` em `batch_actions` e `batch_notices`. Veja o [ADR do módulo](docs/adr/0004-validade-produtos-lotes.md).

Em **Categorias de produtos**, cadastre uma categoria e sua antecedência. Uma regra no lote tem prioridade sobre a regra do produto, da categoria e do padrão. O CSV respeita os filtros aplicados na tela. Documentos já cadastrados na empresa podem ser vinculados ao lote ou a uma providência.

Depois de salvar um produto ou lote, abra seu registro para enviar imagens ou anexos privados. Cada arquivo pode ter até 500 KB. O produto aceita uma foto PNG ou JPEG e o lote aceita até dez arquivos PNG, JPEG ou PDF. Ver e baixar arquivos exige papel de leitura na organização; enviar exige papel de escrita (proprietário, administrador ou editor).

Configure `CRON_SECRET` no ambiente de produção para o agendamento diário de `/api/jobs/lotes` às 12h UTC. O procedimento registra no histórico do lote a faixa de alerta alcançada e sinaliza lotes vencidos sem providência. Chamadas repetidas registram cada faixa apenas uma vez por lote e data de validade. O histórico atual é consultado dentro da plataforma.

### Leitura assistida e integrações de lotes

- Aplique também `0012_label_readings_and_notice_delivery` e `0013_batch_notice_webhooks` antes de publicar esta versão. Conceda `SELECT, INSERT` em `label_readings` e acrescente `UPDATE` às permissões de `batch_notices`.
- Para habilitar leitura assistida de PNG/JPEG, configure `OPENAI_API_KEY` e `PRODUCT_LABEL_OCR_ENABLED=true`. O solicitante é informado de que a imagem será enviada à OpenAI. Os campos sugeridos e a legibilidade estimada ficam vinculados à versão do arquivo. O cadastro continua sujeito à conferência e gravação manual.
- Para alertas por e-mail, configure o remetente Resend e `PRODUCT_ALERT_EMAIL_ENABLED=true`. Cada organização habilita o envio no módulo. Alertas novos são encaminhados ao responsável (proprietário, administrador ou editor com e-mail verificado) ou ao proprietário ou administrador. Lotes vencidos sem providência são encaminhados ao proprietário ou administrador. Falhas ficam no histórico. O status de envio aceito representa a aceitação pelo Resend.
- Para webhooks de alertas, configure `PRODUCT_ALERT_WEBHOOK_URL`, `PRODUCT_ALERT_WEBHOOK_ORGANIZATION_ID` e `PRODUCT_ALERT_WEBHOOK_SECRET`. A URL deve usar HTTPS. O destinatário deve validar `X-Expirion-Signature` com HMAC-SHA256 sobre o cabeçalho `X-Expirion-Timestamp`, um ponto e o corpo bruto. Rejeite timestamps antigos e deduplique pelo `Idempotency-Key` antes de processar. Eventos com erro podem ser reenviados por até 72 horas.
- A rota `GET /api/v1/empresas/{organizationId}/lotes` exige sessão com papel de leitura na empresa, retorna até 100 registros e aceita o `cursor` retornado em `nextCursor`. A resposta concentra os metadados dos lotes e produtos.
- Em **Importar lotes de produtos existentes**, use o CSV com `codigo_produto;lote;validade;fabricacao;unidade`. A primeira coluna corresponde ao código interno exclusivo de um produto já cadastrado. Use datas `AAAA-MM-DD`. Fabricação e unidade podem ficar vazias. Uma linha inválida desfaz o arquivo inteiro.

Use Node.js 22 e pnpm 11.25.0.

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm start
```

Abra http://localhost:3000. O endpoint `/api/health` confirma que o processo responde e não testa dependências externas. A demo não requer variáveis de ambiente.

Consulte [PLAN.md](PLAN.md) para conhecer o escopo entregue e [a decisão sobre a demo](docs/adr/0001-demo-isolada.md) para a separação de dados.

## Banco e autenticação

O projeto Neon de desenvolvimento chama-se docguard-dev e contém o banco docguard. Configure as URLs em .env.local (ignorado pelo Git). DATABASE_URL usa a conexão com pool, DATABASE_URL_DIRECT usa a conexão direta. Use pnpm db:generate ao alterar o schema e pnpm db:migrate para aplicar as migrações versionadas ao ambiente selecionado. A migração inicial já foi aplicada ao banco de desenvolvimento e a demo continua independente do banco.

Para habilitar o login por link, configure AUTH_SECRET, AUTH_URL, RESEND_API_KEY e EMAIL_FROM com um remetente habilitado no Resend. Para desenvolvimento, AUTH_URL deve corresponder à origem local em que você abre a aplicação. Um link verificado dá acesso a /workspace. A entrada abre o painel da empresa quando há um único vínculo elegível, oferece a escolha quando há vários e encaminha ao cadastro inicial quando ainda não há empresas. O cadastro abre diretamente o painel da empresa criada. As sessões são mantidas no PostgreSQL. As instruções de configuração seguem a integração Auth.js com Drizzle e Resend.

Foi validado um envio real pelo Resend em desenvolvimento, a partir de acesso@isl.digital. A aplicação limita os links a três por endereço e 60 no total por janela de 15 minutos, com controle compartilhado no PostgreSQL. O limite por endereço usa HMAC e não armazena o e-mail na tabela de controle.

### Autenticação em duas etapas

Aplique a migração `0003_workspace_mfa` antes de publicar esta versão, inclusive com a exigência de MFA desabilitada. Conceda `SELECT, INSERT, UPDATE` sobre `public.mfa_credentials` ao papel de runtime. Configure `MFA_ENCRYPTION_KEY` com 32 bytes aleatórios em base64url, em um cofre do ambiente correspondente, e ative `MFA_REQUIRED=true`. Guarde uma cópia da chave no procedimento de recuperação. A troca da chave sem migração impede a leitura dos cadastros existentes.

Quando ativado, o segundo fator vale para toda a área autenticada, incluindo o cadastro de empresas e a exportação. A confirmação é por sessão. A matrícula usa aplicativo autenticador e apresenta oito códigos de recuperação de uso único. Os códigos ficam disponíveis durante a configuração inicial.

Os testes aplicam a migração em uma instância PostgreSQL embarcada (PGlite), sem credenciais externas. As tabelas e vínculos constam no [ADR de persistência](docs/adr/0002-persistencia-multiempresa.md).

### Passkeys

Depois da confirmação por e-mail e da configuração inicial do autenticador, abra **Passkeys** no painel para cadastrar a digital, o rosto ou o PIN do dispositivo. Nos próximos acessos, escolha **Entrar com passkey**. O link por e-mail seguido do autenticador ou de um código de recuperação continua disponível.

Aplique a migração `0004_passkeys` e conceda `SELECT, INSERT, UPDATE, DELETE` sobre `public.passkey_credentials` e `SELECT, INSERT, DELETE` sobre `public.passkey_challenges` ao papel de runtime. Ative `PASSKEYS_ENABLED=true` com `MFA_REQUIRED=true`. Use a origem canônica em `AUTH_URL`. Passkeys cadastradas em um domínio de teste pertencem a esse domínio. Consulte o [ADR de passkeys](docs/adr/0003-passkeys.md).

## Área da empresa

Proprietários e administradores têm acesso ao inventário de metadados, vencimentos, calendário mensal, entidades, solicitações internas, contratos, relatórios CSV, auditoria e configurações de categorias e antecedência. Vencimentos usam a data civil e o fuso da organização. A exportação é autenticada e protege campos de texto contra interpretação de fórmulas.

As listas exibem a ação Editar para documentos ativos, entidades, solicitações pendentes, contratos e categorias. Cada alteração é registrada na auditoria. Envio e versionamento de arquivos de documentos, portal externo, anexos e automação de contratos, relatórios em PDF e permissões por unidade continuam no plano de implementação.

## Deploy na Vercel

Para habilitar **Continuar com Google**, configure `AUTH_GOOGLE_ID` e `AUTH_GOOGLE_SECRET` no ambiente correspondente. No cliente OAuth do tipo Aplicativo da Web, registre `https://expirion.cloud/api/auth/callback/google` para produção. Use credenciais separadas para ambientes de teste. No primeiro login, um Gmail confirmado pelo Google é vinculado automaticamente a um cadastro já verificado com o mesmo endereço. Para outros domínios, confirme o e-mail por código e vincule o Google em **Minha conta**. Os acessos seguintes usam o identificador da conta Google.

Para habilitar Microsoft e Facebook, registre os callbacks `https://expirion.cloud/api/auth/callback/microsoft-entra-id` e `https://expirion.cloud/api/auth/callback/facebook` nos respectivos aplicativos web e configure as variáveis indicadas em `.env.example`. O cliente Microsoft aceita contas pessoais e corporativas quando registrado para esse público. Microsoft e Facebook são vinculados pela página **Minha conta**, após o acesso inicial por e-mail ou Google.

Para trocar os links de acesso por códigos de e-mail e disponibilizar e-mail e senha, aplique `0007_email_code_and_password` e conceda `SELECT, INSERT, UPDATE, DELETE` sobre `email_access_codes` e `SELECT, INSERT, UPDATE` sobre `user_passwords` ao papel de runtime. Ative `EMAIL_CODE_ENABLED=true` com o Resend configurado. A senha é definida ou redefinida por código. A redefinição encerra as sessões anteriores.

O projeto docguard usa a raiz do repositório, o preset Next.js, Node.js 22 e pnpm 11.25.0 com lockfile congelado. Os comandos estão em vercel.json. A integração Git publica a partir do conteúdo versionado.

Configure as variáveis por ambiente. Para habilitar o login num ambiente autenticado, use DATABASE_URL de um banco dedicado, AUTH_SECRET exclusivo, AUTH_URL com a origem HTTPS desse ambiente e o remetente e a chave Resend correspondentes. Execute pnpm db:migrate separadamente com a conexão direta do mesmo banco. A conexão direta de migração não é usada pelo runtime. A landing e a demo podem rodar sem as credenciais de autenticação.

## Jornada pública e cadastro

A landing oferece Planos, Criar conta e Entrar. A página /precos apresenta condições de referência e encaminha à página /cadastro com o plano de interesse selecionado. O cadastro confirma o e-mail e conduz à configuração do autenticador e da empresa. O login de usuários existentes permanece em /login. O plano selecionado é persistido na empresa e abre o trial de 14 dias sem cartão; a assinatura paga é feita depois, em Configurações → Assinatura, via Stripe.

## Separação entre login e cadastro

A rota /login envia links apenas para contas com e-mail verificado. Endereços novos começam em /cadastro e só ganham uma conta quando confirmam o link de cadastro. Os links de entrada e de cadastro são vinculados a fluxos distintos. A confirmação do pedido usa a mesma mensagem para endereços elegíveis e inelegíveis.

## Orientação na configuração do MFA

O QR Code é gerado pelo Expirion dentro da tela autenticada. Use um aplicativo como Google Authenticator ou Microsoft Authenticator. A chave manual fica disponível para quem está usando o mesmo celular. Para concluir, digite o código de seis dígitos exibido pelo app. Os oito códigos de emergência ficam em uma seção separada, para uso único quando o autenticador estiver indisponível.

Enquanto a configuração não foi confirmada, a opção Gerar nova chave invalida a chave e os códigos de recuperação mostrados anteriormente. A operação não altera configurações de MFA já confirmadas.
