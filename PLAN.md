# Plano de implementação

- Fase 0 em andamento. Inventário, base Next.js, TypeScript, Tailwind, assets, CI e ADR inicial.
- Fase 1 parcial. Landing e demonstração disponíveis. Login por link com Auth.js, sessão em banco, cadastro e listagem de empresas implementados. Faltam validação com envio real, convites, RBAC completo e rotas públicas adicionais.
- Fase 2 parcial. Regra de vencimento e painel de demonstração disponíveis. Schema e migração iniciais em Drizzle, com categorias e metadados de documentos por organização. Faltam integração da área de documentos, CRUD, storage, scanner, entidades e renovação.
- Fases 3 a 6 pendentes. Jobs, alertas, relatórios, auditoria, cobrança, IA/OCR, solicitações, contratos, WhatsApp, internacionalização, hardening e validação em staging.

## Evidências locais

- Instalação concluída com pnpm 11.25.0 e lockfile registrado.
- Lint e checagem de tipos executados com sucesso.
- Vitest passou em 7 testes de domínio, incluindo limites de vencimento, ano bissexto, validade obrigatória e virada do dia durante horário de verão.
- Build de produção concluído. O Turbopack usa worker threads para executar o PostCSS sem comunicação TCP entre os processos do build.
- Teste HTTP do build passou na landing, no health, na demo, no filtro combinado com busca e no estado sem resultados.
- Playwright, axe e inspeção visual nas quatro larguras continuam pendentes.

## Persistência e onboarding

- A migração 0000_tenancy cria oito tabelas. Três testes de integração aplicam a migração em PGlite e verificam criação de empresa com owner, bloqueio de usuário não verificado e chave estrangeira entre organizações.
- O projeto docguard-dev e o banco docguard foram criados e conferidos no console Neon. A criação usou PostgreSQL 18, região AWS US East 2 e a branch padrão production em um projeto dedicado ao desenvolvimento.
- Conexão e migração verificadas no Neon. O Resend confirmou a entrega de um link de teste. A sessão foi persistida e o reuso do link foi recusado.
- Lockfile conferido com instalação congelada. Lint, tipos, 10 testes e build Webpack passaram. O Webpack foi adotado nos comandos de desenvolvimento e build para contornar a restrição de criação de junctions do Turbopack no ambiente Windows.
- Testes HTTP locais confirmaram landing e demo, login sem credenciais, redirecionamento de cadastro e workspace e resposta 503 da API de sessão sem configuração.
- A migração aplicada via conexão direta criou oito tabelas e registrou uma entrada no histórico do Drizzle. Ambas as conexões validaram o certificado TLS. Um teste transacional no Neon confirmou a rejeição de categoria de outra organização e reverteu os dados de teste.
- O Resend aceitou um único envio de teste e exibiu o status Delivered. O callback criou a sessão, abriu /workspace e rejeitou uma segunda tentativa de usar o mesmo link. O teste rodou localmente com o banco Neon de desenvolvimento.

## Transição para o painel da empresa

- O cadastro abre o painel da nova empresa. A entrada abre a única empresa disponível ou mostra o seletor quando há várias. Criar outra empresa é uma ação separada no seletor.
- O painel usa a sessão e o vínculo da empresa para autorizar o acesso. A contagem real de documentos ativos está disponível para proprietários e administradores.
- Lint, checagem de tipos e 11 testes passaram. O teste HTTP contra a aplicação local com o banco Neon confirmou cadastro e redirecionamento, entrada com uma empresa, escolha entre várias e proteção do painel. Os registros temporários foram removidos pelo teste.

## Módulos do painel

- A área autenticada agora reúne Documentos, Vencimentos, Calendário, Entidades, Solicitações, Contratos, Relatórios, Auditoria e Configurações. Os módulos de gestão estão disponíveis para owner e admin.
- A migração 0001_workspace_modules adicionou entidades, solicitações, contratos e eventos de auditoria. O Neon de desenvolvimento retornou duas migrações e 12 tabelas.
- O inventário aceita metadados, categoria e arquivamento. Prazos e calendário usam a mesma regra de status. Solicitações são registros internos com conclusão manual. Relatórios incluem contagem por situação e CSV. Alterações são registradas em auditoria dentro da transação.
- Pendências destes módulos incluem edição completa, filtros avançados, paginação, arquivos e scanner, solicitações externas, alertas, configuração de equipe e permissões por unidade.
- Lint, tipos, 12 testes e build passaram. O teste HTTP abriu o painel e as nove seções com uma sessão temporária no Neon, confirmou o CSV com proteção contra fórmulas e verificou a resposta 401 para exportação sem sessão.

## Edição de registros

- Cobrir a edição por teste de integração com dois tenants e verificar a auditoria.
- Reutilizar os formulários de cadastro com valores do item selecionado. Validar a atualização no servidor e no banco.
- Exercitar o fluxo autenticado e rodar lint, tipos, testes e build.
- Edição de documentos ativos, entidades, solicitações pendentes, contratos e categorias implementada sem migração. O teste HTTP confirmou formulário preenchido, gravação no Neon e auditoria. A suíte de integração confirmou isolamento e passou em 13 testes.

## Configuração de deploy na Vercel

- Projeto docguard conferido na equipe ivanlagos-projects, conectado ao repositório ivanlago/DocGuard. O último deploy encontrado usava main no commit 4691e5c.
- Preset Next.js e Node.js 22 configurados. Instalação congelada e build com pnpm 11.25.0 registrados no painel e em vercel.json. As configurações de acesso existentes foram preservadas.
- Os segredos locais continuam ignorados. Um deploy autenticado exige variáveis de ambiente voltadas ao banco e remetente daquele ambiente.

- Domínio docguard.cloud vinculado ao deploy da Vercel. O DNS autoritativo continua no GoDaddy, com o registro A indicado no painel. DNS público resolveu e o endpoint HTTPS /api/health retornou 200 na Vercel com TLS validado.

## Preparação de produção

- O projeto Neon docguard-dev foi conferido no Chrome. A migração aditiva 0002_auth_email_limits foi aplicada ao banco existente, e a conexão com pool confirmou a tabela e três migrações registradas.
- A geração de links usa limites de três pedidos por destinatário e 60 por instalação a cada janela de 15 minutos. O teste de concorrência passou com 14 testes no total. Lint, checagem de tipos e build em Node.js 22 passaram.
- Production na Vercel recebeu AUTH_URL, EMAIL_FROM e um AUTH_SECRET exclusivo. A decisão do banco a usar em produção e a chave de envio exclusiva ainda precisam ser confirmadas antes de habilitar o login público.
- Landing e demo públicas verificadas no Chrome nos viewports de 360, 768, 1024 e 1440 px. As duas apresentaram um H1 e nenhuma rolagem horizontal da página. Auditoria axe e área autenticada ainda não foram validadas nessas larguras.

## Ativação do login de produção

- O banco docguard_prod foi criado no projeto Neon existente sem copiar dados de desenvolvimento. As três migrações foram aplicadas. O papel docguard_prod_runtime tem permissões sobre as tabelas da aplicação, sem DDL, sem exclusão de auditoria e sem leitura de documentos ou empresas de desenvolvimento.
- A conexão com pool, o segredo de sessão e a chave Resend exclusiva de envio de isl.digital foram configurados em Production na Vercel. A conexão de migração permanece fora do runtime.
- Vercel publicou o commit 7870ef4 em docguard.cloud. Health retornou HTTP 200. Um link de teste foi entregue pelo Resend, apareceu no spam do Gmail e abriu o workspace; a sessão verificada foi encontrada em docguard_prod. O arquivo temporário de credencial foi removido.

## MFA e ensaio de recuperação

- MFA por sessão implementado para a área autenticada e a exportação, sob MFA_REQUIRED. A chave dedicada protege os segredos TOTP em repouso. Há bloqueio de reuso, limite de tentativas por usuário e oito códigos de recuperação de uso único.
- A migração 0003_workspace_mfa foi aplicada no Neon de desenvolvimento. A migração de produção, as permissões do runtime, a chave exclusiva e a publicação ainda faltam para ativar MFA no site.
- No Neon, o ponto histórico de 10/12/2026 às 21:20 (America/Bahia) foi recuperado na branch docguard-ensaio-recuperacao. Uma consulta somente de leitura em docguard_prod confirmou 3 migrações, uma conta verificada, uma sessão e a tabela de documentos. A branch expira automaticamente em 11/12/2026 às 21:25. A origem não foi restaurada nem modificada pelo ensaio.
- Lint, checagem de tipos, 15 testes e build passaram. O teste HTTP com MFA habilitado no Neon de desenvolvimento confirmou que a sessão de e-mail é redirecionada ao segundo fator, o CSV retorna 403 antes da confirmação, o código do autenticador libera o painel e a API de sessão omite o token.
- Migração 0003_workspace_mfa aplicada a docguard_prod. A Vercel recebeu MFA_ENCRYPTION_KEY e MFA_REQUIRED=true para Production. O papel de runtime pode ler e gravar a matrícula, sem poder excluí-la.
- MFA obrigatório ativo em produção no commit 433f02a. O teste HTTP em docguard.cloud confirmou redirecionamento ao segundo fator, CSV bloqueado, matrícula e acesso após um TOTP válido. A sessão verificada foi encontrada no Neon e os registros temporários foram removidos. O deploy inicial rejeitou uma quebra de linha no segredo; a correção normaliza somente as extremidades antes de validar o formato.

## Jornada pública de cadastro

- Landing com acesso a Planos, Criar conta, Entrar e à demonstração.
- Preços e limites de referência centralizados no catálogo comercial. A escolha de um plano acompanha o cadastro por link, a verificação do segundo fator e a tela inicial de empresa.
- Checkout, ativação de assinatura e cobrança permanecem pendentes. O cadastro funciona sem solicitar cartão.
- Lint, tipos, 15 testes e build passaram. Em teste HTTP local, Planos → Criar conta → confirmação de e-mail → MFA → cadastro da empresa preservou o plano Pro. O envio foi interceptado para não acionar o Resend.

## Correção do login e cadastro

- Login e cadastro ganharam provedores por e-mail separados, com verificação de elegibilidade no servidor, inclusive na API de autenticação.
- Somente o callback de cadastro pode criar usuário. Links antigos emitidos antes da separação precisam ser solicitados novamente após a publicação.
- Configuração de MFA e contas já existentes foram preservadas. As mensagens de e-mail agora usam português do Brasil.
- Validação HTTP local com Neon: endereço desconhecido em Entrar não gerou token nem disparou envio; o cadastro confirmou a conta, o link de cadastro falhou no callback de login e a conta verificada entrou normalmente. Build final em Node.js 22. O Resend foi interceptado no teste, sem mensagens externas.

## Clareza no cadastro do autenticador

- A configuração apresenta aplicativos de exemplo, QR Code gerado localmente, alternativa manual e campo de seis dígitos. Os códigos de emergência ficam em uma área separada, com instruções de armazenamento seguro.
- A chave e os códigos pendentes podem ser substituídos antes da confirmação. A condição de atualização no banco impede substituir um autenticador já confirmado.
- Lint, tipos, 15 testes e build em Node.js 22 passaram. O fluxo HTTP local confirmou QR privado, substituição da chave e ativação do segundo fator com um código de seis dígitos.
- Publicado em docguard.cloud no commit a8bd693. O mesmo teste HTTP passou em produção com uma conta temporária, removida ao final. Nenhum e-mail foi enviado.

## Login com passkeys

- O painel permite cadastrar e remover passkeys depois da configuração inicial do autenticador. O login oferece acesso por passkey e mantém o fluxo por e-mail.
- A migração `0004_passkeys` foi aplicada ao Neon de desenvolvimento. A ativação em produção depende da migração, das permissões do runtime e de `PASSKEYS_ENABLED=true`.
- Lint, tipos e 18 testes passaram. Os testes da rota verificam origem, vínculo com a sessão, rejeição de credencial e consumo único do desafio.
- O build em Node.js 22 passou. No Chrome com autenticador virtual, uma conta temporária no Neon de desenvolvimento cadastrou a passkey e voltou ao painel sem link de e-mail ou código. A conta foi removida ao final.
- A migração foi aplicada em `docguard_prod` e as permissões do runtime foram conferidas. A Vercel republicou `aa224b6` com `PASSKEYS_ENABLED=true`. O teste no Chrome com autenticador virtual confirmou o cadastro e o login no domínio de produção. A conta temporária foi removida e nenhum e-mail foi enviado.

## Identidade Expirion

- O aplicativo usa o nome Expirion, o ícone do guia visual e a nova marca nos pontos de entrada, no painel, nas mensagens de acesso e no cadastro de fatores. Os identificadores criptográficos do MFA permanecem compatíveis com os dados existentes.
- A GoDaddy aponta `expirion.cloud` para a Vercel. O HTTPS e a origem de autenticação de produção estão ativos no novo domínio. Os endereços `docguard.cloud` e `www.expirion.cloud` redirecionam com HTTP 308, preservando caminho e parâmetros.
- A validação de produção confirmou HTTP 200 no novo login, callbacks de login e cadastro no novo domínio e o identificador WebAuthn `expirion.cloud`. Nenhum e-mail foi enviado.
- Após a troca de origem, entrar por e-mail e autenticador ou código de recuperação e cadastrar uma nova passkey no novo domínio. Passkeys do domínio anterior não podem ser transportadas para o novo.
- Lint, 18 testes e build em Node.js 22 passaram.

## Hero da página inicial

- A hero usa o texto e a composição da referência Expirion, com a arte do notebook em WebP e links para planos e demonstração.
- Lint, TypeScript e build em Node.js 22 passaram. O HTML gerado contém o título, os destaques, a imagem e os dois links.
# Validade de produtos e lotes

- Ativação por organização, cadastro manual de produtos e lotes, quantidade de referência com data, responsáveis, faixas de alerta no painel e histórico de providências. A visão geral, o calendário e o CSV apresentam os vencimentos do módulo.
- Os testes com PostgreSQL embarcado cobrem ativação, isolamento entre empresas, responsabilidade, duplicidade e encerramento auditável.
- Continuação local nas migrações `0008` a `0011`. Catálogo de categorias por organização, alertas por categoria, produto e lote, filtros compartilhados com o CSV, documentos vinculados, providências personalizadas, arquivos privados e histórico de alertas com agendamento diário.
- A validação no PostgreSQL embarcado cobre precedência de regras, isolamento de vínculos e anexos, registro de providências e ausência de duplicação no agendamento.
- Continuação local nas migrações `0012` e `0013`. Leitura assistida de imagens com sugestões revisadas manualmente e origem por versão do arquivo. E-mail por adesão da organização, escalonamento para a gestão, histórico de aceite pelo provedor, CSV de lotes, API paginada com sessão e webhook assinado por organização.
- Continuam pendentes GS1 DataMatrix, WhatsApp, XLSX, credenciais para consumo autônomo da API, internacionalização e limites por assinatura. A configuração comercial atual registra interesse em planos.
- No Neon de produção, os serviços do commit publicado cadastraram um produto, um lote e dois arquivos PNG sintéticos. A leitura de metadados e dos bytes coincidiu com o arquivo original. A transação foi revertida. O teste usou a conexão proprietária porque o Neon não permite alternar para o papel de runtime nessa conexão. A validação da interface autenticada depende de uma sessão aberta.

## Confirmação de cadastro

- A tela orienta a entrar ou corrigir o e-mail com a mesma mensagem para todos os endereços. Lint, TypeScript e as duas rotas de confirmação foram verificados localmente.

## Orientação de acesso e primeiro uso

- A configuração traz o QR Code e o campo de confirmação em sequência. Os códigos de recuperação ficam junto da ação de entrada, e a tela orienta o uso da passkey depois do primeiro acesso.
- Lint, TypeScript e 19 testes passaram.

## Criação do painel

- Na criação do painel, a interface aceita o nome da pessoa ou da empresa e oferece país por nome e fuso por cidade. A lista foi verificada com 249 códigos de país e 419 fusos reconhecidos pelo Node.js 22, incluindo Brasília e Salvador.

## Acesso com Google

- Vinculação automática do Gmail após validação do perfil Google e do e-mail já verificado no Expirion. O vínculo é gravado pelo identificador Google, em transação, preservando vínculos existentes. Endereços de outros domínios passam pela confirmação por código no primeiro acesso.

- O cadastro e o login oferecem Google quando o cliente OAuth está configurado. Uma conta existente usa Minha conta para vincular explicitamente o Google à sessão verificada.
- Lint, TypeScript e 20 testes passaram. O vínculo foi testado quanto à sessão e à expiração da solicitação. A validação com o Google aguarda as credenciais OAuth.

## Opções de acesso

- A produção desativou passkeys e a exigência do aplicativo autenticador. O piloto Google permanece disponível.
- O código adiciona Microsoft e Facebook com vínculo a uma sessão existente e credenciais separadas. E-mail passa a oferecer código de uso único e senha com recuperação por código, sob EMAIL_CODE_ENABLED.
- A migração 0007, as permissões do runtime e as credenciais dos provedores externos precedem a ativação. Os testes locais confirmaram consumo único, redefinição da senha e revogação da sessão anterior.
## Páginas públicas de privacidade e exclusão de dados

- As rotas `/privacidade` e `/exclusao-de-dados` são públicas e aparecem no rodapé da página inicial.
- Pedidos de privacidade e exclusão são recebidos pelo canal público `contato@isl.digital`. A página de exclusão orienta sobre o pedido de exclusão da conta ou dos dados recebidos do Facebook.

## Fase 1 do lançamento — alertas de documentos

- Migração `0014_document_alerts`: `document_alerts_enabled` e `document_alert_days` (padrão 30, 15, 7, 1 e 0) em `organizations`, `responsible_id` em `documents` com FK composta para `memberships` e tabela `document_notices` com unicidade por organização, documento, validade e faixa.
- O cron diário existente (`/api/jobs/lotes`) registra os alertas de documentos (vencido gera faixa -1; arquivado ou sem validade não gera) e envia um e-mail-resumo diário por destinatário via Resend, atrás de `DOCUMENT_ALERT_EMAIL_ENABLED`, com histórico de envio/falha/ignorado.
- Configurações ganharam o painel de alertas (liga/desliga, faixas e histórico) e o formulário de documento, o responsável pelos alertas.
- Testes com PostgreSQL embarcado cobrem faixas, idempotência, vencido, arquivado, empresa desligada, isolamento entre empresas, edição de validade, responsável e validação das faixas.
- Para publicar: aplicar a migração, conceder as permissões do papel de runtime descritas no README e definir `DOCUMENT_ALERT_EMAIL_ENABLED=true` na Vercel.

## Fase 2 do lançamento — cobrança com Stripe

- Migração `0015_billing_subscriptions`: `organizations.selected_plan`, tabela `subscriptions` (provider, ids do provedor, plano, status, período, trial, carência, cancelamento) e `billing_events` com unicidade provider + event_id para idempotência de webhook. Campo `provider` prepara um segundo provedor (ex.: Asaas/Pix) sem reescrever a cobrança.
- Cadastro persiste o plano escolhido e abre trial local de 14 dias sem cartão, com limites do Pro. Limites contam documentos ativos e membros, com enforcement no servidor dentro da transação (criar documento e adicionar membro). Carência de 7 dias após fatura vencida; depois, somente leitura sem apagar dados. Empresa sem assinatura (legado) segue sem limites até assinar.
- Checkout hospedado e Billing Portal da Stripe via rotas de servidor (`/api/billing/checkout`, `/api/billing/portal`); webhook `/api/webhooks/stripe` verifica assinatura e trata checkout, ciclo de assinatura e pagamento de fatura. Preços BRL 49,90/149,90/399,90 e USD/EUR 12/39/99 via variáveis `STRIPE_PRICE_*`. Troca de plano/cancelamento no próximo ciclo, sem pró-rata (configuração do portal).
- Configurações ganharam o painel Assinatura (plano, status, uso versus limite, botões Checkout/Portal).
- Proteção anti-assinatura-duplicada: quem já tem assinatura no provedor (trialing/active/past_due, cancelamento agendado ou ainda dentro do período pago) não ganha um segundo Checkout — é desviado para o Billing Portal e o painel esconde os botões de assinar. A criação da sessão de Checkout (e do cliente) usa chave de idempotência por organização + plano + moeda em janela de 15 minutos, para clique duplo/retry devolver a mesma sessão. Trial local sem assinatura no provedor, legado sem linha de assinatura e canceled/incomplete_expired fora do período pago podem assinar normalmente.
- Testes PGlite + Stripe mockado cobrem trial, limites (ativo versus arquivado, membros), somente leitura, carência, legado, idempotência e transições do webhook, parâmetros de Checkout/Portal e a proteção anti-assinatura-duplicada. Nenhuma chamada real à Stripe nos testes.
- Para publicar: registrar a `0014` no histórico do Drizzle de produção antes do próximo `db:migrate`, aplicar a `0015` com GRANT do papel de runtime, criar produtos/preços e webhook na Stripe (teste antes de live) e preencher as variáveis na Vercel.

## Fase 3 do lançamento — convites de equipe e papéis

- Migração `0016_invitations`: tabela `invitations` (organização, e-mail normalizado, papel, `token_hash` — nunca o token puro —, estado pending/accepted/revoked/expired, convidado por, aceito por/em, expira em) com índice único parcial de um convite pendente por organização + e-mail e check de papel convidável (admin/editor/viewer). Enum `invitation_status` novo; `member_role` inalterado.
- Matriz pura em `domain/permissions.ts` (`can(role, action)`): leitura para owner/admin/editor/viewer; escrita de conteúdo sem viewer; configurações e equipe para owner/admin; cobrança e transferência de propriedade só do owner (decisões do Ivan em 19/12/2026, com editor podendo ser responsável por alertas com e-mail verificado). Checks `owner/admin` espalhados (workspace, organizações, produtos/lotes, arquivos, importação, leitura OCR, Stripe, destinatários de alertas) trocados pela matriz; `manager`/`external` seguem no enum, sem acesso.
- `services/invitations.ts`: criar (limite contando membros + convites pendentes, via cobrança), reenviar (novo token invalida o anterior), revogar, aceitar (token + e-mail verificado conferem, na transação), trocar papel, remover (desvincula responsável, preserva auditoria e registros) e transferir propriedade (quem transfere vira admin). Escritas da equipe travam a linha da organização; auditoria `team.*` em todas as ações. E-mail do convite pelo Resend com o remetente atual.
- Tela Equipe em Configurações (membros com papel, convidar, pendentes com reenviar/revogar, remover, transferir) e rota `/convite/[token]` (mostra empresa e papel, pede login/cadastro com o e-mail convidado e volta ao convite após login, código ou MFA; aceite cai no painel da empresa). Painel Assinatura mostra convites pendentes no uso e esconde Checkout/Portal de quem não é owner.
- Testes PGlite + matriz pura cobrem aceite amarrado ao e-mail, reutilizado/expirado/revogado, limite com pendentes sem dupla contagem, viewer sem escrita pela chamada direta, admin sem mexer no owner nem na cobrança, remoção com histórico, transferência com um único owner, editor responsável por alertas e isolamento entre empresas.
- Para publicar: aplicar a migração `0016_invitations` e conceder ao papel de runtime `SELECT, INSERT, UPDATE` em `invitations` e `DELETE` em `memberships` (e `UPDATE` nas colunas `responsible_id` de `documents`/`monitored_batches`, se as permissões forem por coluna). Nenhuma variável nova; o e-mail usa o Resend já configurado.

## Fase 4 do lançamento — hero novo e página principal

- Hero refeito sem texto em imagem: selo "Para empresas que não podem perder um prazo", título "Nenhum vencimento importante passa despercebido", CTA "Começar grátis" (trial de 14 dias sem cartão, já existente) e "Ver demonstração". A imagem `/images/expirion-hero.webp` saiu da landing.
- Painel do hero montado em código (`app/public/hero-panel.tsx`): barra de navegador com `expirion.cloud`, logo atual, "Visão geral dos vencimentos", "142 itens monitorados", "+ Novo item" (link para cadastro), linhas fictícias de vários segmentos com prazos relativos e cartão flutuante de alerta por e-mail ("Alvará sanitário vence em 7 dias"). Abas Todos/Saúde/Contabilidade/Construção/Condomínios trocam os exemplos. No mobile: título → botões → painel, cartão de alerta abaixo do painel, sem cobrir conteúdo.
- Todos os textos da landing em chaves separadas (`app/public/landing-copy.ts`, pt-BR), prontos para tradução; prazos relativos, números e preços via `Intl` com o locale ativo; `aria-label`/alt também vêm das chaves. i18n completo não foi implementado.
- Seções: recursos com exemplos concretos (+ equipe com papéis), como funciona com linha do tempo de alertas 30 → 15 → 7 → 1 → vencimento, cartões de segmento com exemplos, planos na landing (Starter R$ 49,90, Pro R$ 149,90, Business R$ 399,90, via `domain/commercial-plans.ts`), FAQ ampliado para 7 perguntas com respostas conferidas no código (e-mail/resumo diário e faixas configuráveis; lotes com quantidade de referência, sem prometer estoque; multiempresa e papéis owner/admin/editor/viewer; CSV só para lotes de produtos cadastrados, até 100 por arquivo; trial sem cartão e cancelamento no painel valendo no próximo ciclo) e chamada final "Comece a organizar os vencimentos da sua empresa".
- Página de preços corrigida: removido o aviso de que pagamento/ativação não estavam disponíveis (Fase 2 já fechou a cobrança); texto do trial de 14 dias sem cartão e CTA "Começar grátis". Título da página amplo: "Expirion | Controle de vencimentos de documentos e lotes".
- Validação: eslint, `tsc --noEmit`, vitest (11 arquivos, 55 testes, incluindo 3 novos da copy do hero) e `next build --webpack` passando; HTML pré-renderizado conferido (preços, título, ausência da imagem antiga). Sem commit/push nesta etapa.

## Fase 4 do lançamento — observabilidade

- `/api/health` real: `select 1` com teto de 2s (`checkDatabase` em `db/client.ts`), resposta só `{status:"ok"}` (200) ou `{status:"degraded"}` (503), sem autenticação nem detalhe de infraestrutura; motivo só no log.
- Logger estruturado JSON (`services/logger.ts`): níveis com `LOG_LEVEL`, contexto seguro (rota/evento/organização/contagens/durações/status do provedor), redação de chaves sensíveis, máscara de e-mails e erro sem stack (nome/mensagem sanitizada/código/digest). Aplicado no webhook da Stripe (recebido/processado/duplicado/ignorado/rejeitado/falha, com 500 explícito para a Stripe reenviar), no job diário (início/fim com contagens/falha por canal via `allSettled`/rejeição 401), nos envios Resend (documentos, lotes, convite, código e link de acesso: sucesso/falha/adiado/desligado), no webhook de lotes e nos erros de billing (checkout/portal/desvio/indisponível, sem logar URL de sessão).
- Erro global amigável sem stack: `app/error.tsx` e `app/global-error.tsx` (pt-BR, tentar novamente, digest para suporte) e `instrumentation.ts` com `onRequestError` logando `request.error` (caminho sem query string).
- Sentry opcional sem SDK (ADR 0007): com `SENTRY_DSN`, eventos `error` vão ao endpoint de envelope via fetch (timeout 2s, nunca lança); sem a variável, nada acontece. `SENTRY_DSN`/`LOG_LEVEL` no `.env.example`.
- `docs/runbook-producao.md`: o que monitorar (health, logs Vercel, Neon, entregas do webhook Stripe, Resend, cron), catálogo de eventos, checklist de produção (variáveis, GRANTs do runtime nas 0014/0015/0016, backup/restore Neon testado, registro das 0014/0015/0016 no histórico do Drizzle com hash/`when` e SQL idempotente) e procedimentos de incidente (webhook falhando, job não rodou, e-mail não sai, página logada quebrada pós-deploy/migração).
- Validação: eslint, `tsc --noEmit`, vitest 13 arquivos/64 testes (9 novos: logger/redação/Sentry e health 200/503) e `next build --webpack` passando; smoke do build sem `DATABASE_URL` respondeu health 503 degradado em ~90ms e home 200, com log JSON do motivo. Com o paralelismo padrão do vitest nesta VM, 3 arquivos PGlite estouraram o timeout de hook de 30s; com `--maxWorkers=2` a suíte inteira passou. Sem commit/push nesta etapa.

## Internacionalização — Onda 1 (fundação + superfícies públicas)

- Decisão do Ivan em 20/12/2026: começar o multilíngue pelo escopo enxuto (pt-BR + en + es; fr/de/it e nl/pl em ondas seguintes; árabe fora). ADR 0008 registra arquitetura e próximas etapas.
- Infraestrutura em `i18n/`: locales/prefixos/cookie/detecção (`locales.ts`), dicionários en/es tipados a partir do pt-BR (`landing.ts`) e metadata com canonical/hreflang (`metadata.ts`). pt-BR segue na raiz; `/en` e `/es` servem landing, preços e demo traduzidos; detecção só na raiz via `proxy.ts` (cookie > Accept-Language, bots sem redirecionamento); seletor de idioma no header/rodapé grava o cookie e mantém a página.
- Preços exibidos por idioma (BRL/USD/EUR) e formatos Intl (prazos relativos, números, datas da demo). Sitemap com alternates. CSS novo com propriedades lógicas.
- Testes novos em `i18n/i18n.test.ts`: chaves/placeholders idênticos entre idiomas, string não traduzida, rotas/detecção/hreflang e prazos relativos en/es.
- Pendente na Onda 1: revisão humana en/es, decisão ES LatAm (USD/EUR), extração de strings do app logado/login/cadastro com preferência do usuário/organização, e-mails no idioma do destinatário, `locale` na Stripe, termos/privacidade traduzidos com revisão jurídica e `<html lang>` no servidor (migração para `app/[locale]`).

## Internacionalização — Onda 1, etapa 2 (app logado + autenticação)

- Plural da linha do tempo/demo corrigido com `Intl.PluralRules` (singular em 1 dia/day/día).
- Login/cadastro/convite ganharam rotas `/en` e `/es` (pt-BR na raiz); código por e-mail, MFA, conta e passkeys traduzidos via cookie de idioma. CTAs públicos en/es apontam para o cadastro localizado.
- Workspace inteiro traduzido (home/onboarding, dashboard, navegação, documentos, vencimentos, calendário, entidades, solicitações, contratos, produtos/lotes com leitura assistida de rótulo, relatórios, auditoria, configurações/equipe/assinatura/alertas) com dicionários tipados `i18n/auth.ts`, `i18n/workspace.ts`, `i18n/sections.ts` e testes de chaves/placeholders.
- Preferência de idioma: cookie `expirion-locale` (seletor no app/páginas públicas) > `organizations.locale` > pt-BR. Sem migração nova; persistência por usuário no banco fica para a tela de preferências da conta.
- Pendente na Onda 1: revisão humana en/es, decisão ES LatAm (USD/EUR), e-mails no idioma do destinatário, `locale` na Stripe, termos/privacidade traduzidos com revisão jurídica e `<html lang>` no servidor.

## Tela de acesso redesenhada (login/cadastro)

- Nova tela de login/sign up nos 3 idiomas (pt-BR raiz, `/en`, `/es`): painel lateral da marca (cores do hero), abas Entrar/Criar conta preservando idioma, plano e retorno de convite, formulário e-mail + senha visível com mostrar/ocultar senha, login com Google, envio de código por e-mail a partir da própria tela (e-mail compartilhado entre os formulários) e botões Facebook/Microsoft apenas como espaço reservado desabilitado ("Em breve") — sem ativar login social novo.
- Login com senha e envio de código reutilizam as regras existentes (`enterWithPassword`/`issueEmailCode`); cadastro segue confirmando o e-mail por código, com senha definível depois. Erros traduzidos via `i18n/auth.ts`.
- Validação: eslint e `tsc --noEmit` limpos; testes de i18n e de banco verdes isolados (flake de timeout PGlite nesta VM na suíte completa); `next build --webpack` OK; smoke 200 em `/login`, `/en/login`, `/es/login`, `/cadastro`, `/en/cadastro`, `/es/cadastro` com Google/Facebook/Microsoft e campo de senha presentes.
- Ajuste de viewport da tela de acesso (print do Ivan em `/es/login`): cartão compactado no desktop com medidas em `vh`/`clamp` (dois degraus, telas baixas ≤820px mais compactas) e seletor de idioma na linha do link inicial, mantendo abas, Google, Facebook/Microsoft "Em breve", e-mail/senha, código por e-mail e seletor na primeira dobra (~842px em 950px úteis; ~672px em 768px, estimativa analítica). Mobile sem mudança de layout além do seletor no topo.
- Ajuste do botão mostrar/ocultar senha (print do Ivan): só ícone (olho/olho riscado) com aria-label/title traduzidos, reveal nativo do Edge oculto (`::-ms-reveal`), e hover/foco contidos dentro do campo — botão ancorado com 4px de margem interna e raio de canto compatível com o input (7px no lado final), foco visível por sombra interna, sem vazar da borda arredondada.

## Internacionalização — Onda 1, pendências (e-mails, Stripe, legal, moeda es)

- E-mails transacionais no idioma do destinatário (`i18n/email.ts`, dicionários tipados pt-BR/en/es, datas/números/plural via Intl, remetente EMAIL_FROM intacto): alertas de documentos/lotes usam `organizations.locale` (job sem sessão; preferência pessoal vive só no cookie — coluna de preferência do usuário fica como proposta futura, sem migração nesta etapa); convite usa cookie de quem convida > `organizations.locale`, com link já na rota do idioma; link de acesso usa o cookie da requisição, como o código. Fallback pt-BR.
- Stripe `locale` no Checkout e no Billing Portal (pt-BR/en/es), fonte cookie do usuário > `organizations.locale`, sem mudar preços/moedas.
- Termos, Privacidade e Exclusão de dados traduzidos EN/ES (`i18n/legal.ts` + `app/public/legal-page.tsx`), rotas `/en|/es/termos|privacidade|exclusao-de-dados`, rodapé e cadastro localizados, metadata hreflang e sitemap. Placeholders legais visíveis traduzidos, sem inventar CNPJ/endereço/DPO. Rascunho: sem revisão jurídica nem nativa.
- Decisão do Ivan em 21/12/2026: moeda do espanhol de EUR para USD (foco LatAm) — `localeCurrency.es = "USD"`; landing/preços/onboarding coerentes e checkout nos price IDs USD existentes. EUR continua no catálogo Stripe para uso futuro; organizações existentes em EUR não mudam.
- Pendente: revisão humana nativa EN/ES, revisão jurídica dos textos legais, preencher placeholders legais e, se desejado, preferência de idioma do usuário no banco (migração futura).
