# Pendências legais e contábeis do Expirion

Lista do que precisa de decisão do Ivan e/ou revisão de advogado e contador antes de tratar os textos
legais como definitivos. Criada em 20/12/2026, junto com a atualização de `app/privacidade/page.tsx`,
`app/exclusao-de-dados/page.tsx` e a criação de `app/termos/page.tsx`.

> Os textos publicados são um rascunho consistente com o funcionamento atual do produto, **não** uma
> revisão jurídica. Os placeholders `[PREENCHER: ...]` aparecem de propósito nas páginas e precisam ser
> substituídos antes de divulgar os textos como versão final.

## 1. Dados da empresa (preencher nos textos)

- [x] CNPJ publicado nos textos em 29/12/2026: 50.948.214/0001-62 (MEI, nome fantasia ISL Desenvolvimento e Tecnologia).
- [x] Sede publicada só como Salvador/BA por decisão do Ivan em 29/12/2026 (endereço completo não exposto); foro da comarca de Salvador/BA.
- [x] Nome empresarial nos textos: 50.948.214 Ivan Silva Lago (ISL Desenvolvimento e Tecnologia). Confirmar com contador o uso em faturas/notas e o CNAE para software/SaaS.
- [x] DPO publicado em 29/12/2026: Ivan Silva Lago, canal contato@expirion.cloud (qualquer contato pelo mesmo e-mail).
      Avaliar com advogado se a ISL se enquadra em hipótese de dispensa de DPO (agente de tratamento de
      pequeno porte) e, mesmo se dispensada, se mantém um canal de privacidade nomeado.

## 2. Revisão jurídica dos textos

- [ ] Advogado revisar Política de Privacidade, Termos de Uso e página de Exclusão de dados (LGPD, CDC,
      Marco Civil, comércio eletrônico — Decreto 7.962/2013).
- [ ] Validar a divisão controladora × operadora e a necessidade de um DPA (acordo de tratamento de dados)
      para clientes, em especial clínicas/hospitais e escritórios que tratam dados de terceiros.
- [ ] Validar bases legais, prazos de retenção e o mecanismo de transferência internacional (art. 33 da
      LGPD) para cada subprocessador: Vercel, Neon, Resend, Stripe, Google/Microsoft/Facebook (login) e
      OpenAI (leitura de rótulo). Confirmar DPAs/cláusulas de cada fornecedor e as regiões onde os dados
      ficam (Neon/Vercel/Resend).
- [ ] Validar cláusulas de responsabilidade (teto de 12 meses, exclusão de danos indiretos), reembolso,
      cancelamento sem pró-rata e direito de arrependimento para clientes pessoa física/consumidor.
- [ ] Confirmar os prazos assumidos na página de exclusão (confirmação em 5 dias úteis; conclusão ou
      resposta fundamentada em 15 dias corridos) e se a operação consegue cumpri-los.
- [ ] Definir prazo real do ciclo de backups (Neon/Vercel) e preencher nas páginas de privacidade e exclusão.
- [x] Suporte sem horário assumido nos Termos (decisão de 29/12/2026); contato pelo contato@expirion.cloud.
- [ ] Avaliar a necessidade de registro de aceitação dos Termos (versão aceita, data, usuário) no cadastro
      e de aviso/reaceite quando os Termos mudarem de forma relevante.
- [ ] Verificar exigências dos provedores de login social (Google/Microsoft/Facebook) quanto a URLs de
      privacidade, exclusão de dados e nome exibido nos consentimentos.

## 3. Operação de privacidade (processo, não só texto)

- [ ] Criar procedimento interno para atender pedidos de titulares (acesso, correção, exclusão,
      portabilidade): quem recebe, como confirma identidade, como executa e como registra.
- [ ] Hoje **não há** exclusão self-service de conta/organização no produto; o atendimento é manual pelo
      e-mail. Decidir se implementa a função (com transferência de propriedade e cancelamento de assinatura
      no fluxo) ou mantém o processo manual documentado.
- [ ] Plano de resposta a incidente de segurança (LGPD art. 48): detecção, avaliação, comunicação à ANPD
      e aos titulares nos prazos regulamentares.
- [ ] Registro das operações de tratamento (art. 37) e, se aplicável, relatório de impacto (RIPD) —
      atenção à leitura de rótulos via OpenAI e a dados de saúde que clientes possam inserir.
- [ ] Confirmar se a leitura de rótulo (OpenAI) está habilitada em produção
      (`PRODUCT_LABEL_OCR_ENABLED` + `OPENAI_API_KEY`); se não estiver, decidir se a menção fica como
      recurso condicional. Se estiver, confirmar termos de uso de dados da API e retenção aplicável.
- [ ] Se um dia entrar analytics/marketing (hoje não há nenhum no código), atualizar a seção de cookies e
      avaliar banner/consentimento antes de publicar.

## 4. Contabilidade, impostos e faturamento

- [ ] Confirmar com contador qual CNPJ fatura o Expirion e se o regime atual comporta a receita projetada.
- [ ] **MEI e teto:** se a operação estiver no MEI, verificar o limite anual de faturamento, a atividade
      (CNAE) permitida para software/SaaS, o desenquadramento ao estourar o teto e a migração para ME
      (Simples Nacional) com antecedência — inclusive o impacto de receitas em USD/EUR.
- [ ] Emissão de NFS-e para clientes no Brasil: município, código de serviço, alíquota de ISS, integração
      ou emissão manual a partir dos eventos da Stripe, e conciliação com os recebimentos.
- [ ] Tributação da receita de SaaS (ISS × ICMS, PIS/Cofins, IRPJ/CSLL conforme o regime) e retenções
      quando o cliente for pessoa jurídica.
- [ ] **Vendas internacionais (USD/EUR):** imposto sobre serviços digitais no país do cliente (VAT/GST,
      ex.: UE/Reino Unido), uso ou não do Stripe Tax, registro em regimes como OSS, câmbio e fechamento,
      e como a Stripe brasileira liquida vendas ao exterior.
- [ ] Definir se os preços exibidos são finais (impostos incluídos) ou acrescidos de tributos, por moeda,
      e ajustar Termos/página de preços conforme a decisão.
- [ ] Política de chargeback/estorno e de nota fiscal em caso de reembolso ou cobrança indevida.

## 5. Contratos e clientes piloto

- [ ] Modelo de contrato/condições para pilotos e plano Enterprise (SLA, suporte, limites, DPA, prazo,
      saída e devolução/exclusão de dados).
- [ ] Termo de confidencialidade (NDA) para pilotos que compartilhem dados reais.
- [ ] Definir se pilotos gratuitos têm os mesmos Termos públicos ou condições próprias por escrito.
- [ ] Revisar textos comerciais (landing/preços) para não prometer o que os Termos limitam — em especial
      alertas ("não garantia"), trial, cancelamento e somente-leitura.

## Decisões já refletidas nos textos (conferir se continuam válidas)

- Trial de 14 dias sem cartão, limites do Pro durante o teste; fim do teste sem assinatura = somente
  leitura, sem apagar dados.
- Planos Starter R$ 49,90/US$ 12/€ 12 (100 documentos, 3 membros), Pro R$ 149,90/US$ 39/€ 39 (500, 10),
  Business R$ 399,90/US$ 99/€ 99 (2.500, 30); convites pendentes contam no limite de membros.
- Cancelamento no portal da Stripe valendo no próximo ciclo, sem pró-rata; falha de pagamento com
  carência de 7 dias e depois somente leitura.
- Cartão inserido só na Stripe; Expirion não recebe nem guarda dados de cartão.
- Cookies somente necessários; nenhum analytics/publicidade no código atual.
- Subprocessadores listados a partir do código: Vercel, Neon, Resend, Stripe, Google/Microsoft/Facebook
  (login, quando habilitados) e OpenAI (leitura de rótulo, quando habilitada e solicitada).
