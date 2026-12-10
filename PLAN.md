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
