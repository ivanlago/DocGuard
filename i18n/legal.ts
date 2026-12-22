// Textos legais (Termos, Privacidade, Exclusão de dados) nos três idiomas,
// tipados a partir do pt-BR: chave faltante quebra a compilação e a forma
// dos blocos/segmentos é conferida em legal.test.ts. O JSX é único
// (app/public/legal-page.tsx); aqui só mora o texto.
//
// ATENÇÃO: en/es são tradução assistida, SEM revisão jurídica nem revisão
// nativa. Os placeholders [PREENCHER: ...] do pt-BR foram mantidos visíveis
// e traduzidos ([TO COMPLETE: ...] / [COMPLETAR: ...]); nenhum dado
// (CNPJ, endereço, encarregado/DPO, comarca) foi inventado. Preços, limites
// e prazos são os mesmos nos três idiomas; só o formato numérico muda.

import type { Locale } from "./locales";

export type LegalDocId = "terms" | "privacy" | "dataDeletion";

/** Rota canônica (sem prefixo) de cada documento; slugs mantidos em en/es. */
export const legalPaths: Record<LegalDocId, string> = {
  terms: "/termos",
  privacy: "/privacidade",
  dataDeletion: "/exclusao-de-dados",
};

/**
 * Trecho inline de um parágrafo/item: texto puro, negrito, link interno
 * para outro documento legal (id preservado na tipagem) ou e-mail de
 * contato (o endereço é fixo no componente; só o assunto é traduzido).
 */
export type LegalSegment =
  | string
  | { strong: string }
  | { id: LegalDocId; text: string }
  | { emailSubject: string };

export type LegalBlock =
  | { h2: string }
  | { p: readonly LegalSegment[] }
  | { ul: readonly (readonly LegalSegment[])[] }
  | { ol: readonly (readonly LegalSegment[])[] };

/** Alarga os literais do pt-BR mantendo chaves e ids (mesmo padrão de landing.ts). */
type Widen<T> = T extends string
  ? string
  : T extends readonly (infer U)[]
    ? readonly Widen<U>[]
    : { [K in keyof T]: K extends "id" ? T[K] : Widen<T[K]> };

const ptBR = {
  terms: {
    metaTitle: "Termos de Uso",
    metaDescription:
      "Condições de uso do Expirion: serviço, conta, planos, trial, cobrança, cancelamento, responsabilidades e limites.",
    heading: "Termos de Uso do Expirion",
    updatedLabel: "Última atualização:",
    updatedDate: "20 de dezembro de 2026.",
    blocks: [
      {
        p: [
          "Estes Termos de Uso regulam o acesso e o uso do Expirion, serviço de acompanhamento de vencimentos operado pela ISL Desenvolvimento e Tecnologia (ISL Digital), CNPJ [PREENCHER: CNPJ], com sede em [PREENCHER: endereço completo da sede], contato ",
          { emailSubject: "Termos de Uso do Expirion" },
          ". Ao criar uma conta, aceitar um convite de equipe ou usar o serviço, você concorda com estes Termos e com a ",
          { id: "privacy", text: "Política de Privacidade" },
          ". Se você usa o Expirion em nome de uma empresa ou organização, declara ter poderes para representá-la e vinculá-la a estes Termos; nesse caso, “cliente” é essa organização.",
        ],
      },
      { h2: "1. O serviço" },
      {
        p: [
          "O Expirion é uma plataforma multiempresa (SaaS) para cadastrar e acompanhar vencimentos de documentos, contratos, produtos e lotes, organizar responsáveis e equipes e receber alertas por e-mail conforme as configurações de cada organização. Recursos podem variar conforme o plano contratado e evoluir ao longo do tempo.",
        ],
      },
      {
        p: [
          "O Expirion é uma ferramenta de organização e lembrete. Ele ",
          { strong: "não é" },
          " consultoria jurídica, contábil, regulatória, sanitária ou de qualquer outra natureza, não substitui os sistemas e controles oficiais da sua organização e não decide por você o que renovar, descartar, dispensar ou utilizar.",
        ],
      },
      { h2: "2. Conta, acesso e equipe" },
      {
        ul: [
          [
            "A conta é pessoal e intransferível. Você é responsável por manter o acesso ao seu e-mail e aos seus meios de autenticação (link ou código por e-mail, senha, verificação em duas etapas, passkey ou login por provedor externo, conforme disponíveis) e por toda atividade realizada com a sua conta. Avise-nos imediatamente se suspeitar de acesso não autorizado.",
          ],
          [
            "Dentro de cada organização, os membros têm papéis com permissões distintas: proprietário (owner), administrador, editor e visualizador. Somente o proprietário gerencia a assinatura e a cobrança, transfere a propriedade e exclui a organização. Convites de equipe são enviados ao e-mail indicado, valem por 7 dias, só podem ser aceitos por quem controla aquele e-mail e contam no limite de membros do plano enquanto estiverem pendentes.",
          ],
          [
            "O cliente é responsável por gerenciar quem tem acesso ao seu ambiente, atribuir os papéis adequados e remover prontamente quem deixar de precisar de acesso.",
          ],
          [
            "Você deve fornecer informações verdadeiras e mantê-las atualizadas, inclusive um e-mail válido para acesso, alertas e comunicações sobre a conta e a cobrança.",
          ],
        ],
      },
      { h2: "3. Dados do cliente" },
      {
        p: [
          "Os dados e arquivos que o cliente insere no Expirion continuam sendo do cliente. Você nos concede uma licença limitada, não exclusiva e gratuita para hospedar, processar, exibir e transmitir esses dados apenas na medida necessária para operar, proteger e dar suporte ao serviço — por exemplo, armazenar os registros, gerar alertas, enviar e-mails aos responsáveis e, quando solicitado, enviar uma imagem de rótulo para leitura assistida.",
        ],
      },
      {
        p: [
          "O cliente é responsável pela exatidão e pela legalidade dos dados inseridos, por ter os direitos e as bases legais necessários para incluí-los (inclusive dados pessoais de terceiros) e por conferir datas e informações antes de agir com base nelas. Recomendamos manter cópias próprias dos registros importantes; relatórios podem ser exportados em CSV nas telas em que esse recurso está disponível.",
        ],
      },
      { h2: "4. Planos, limites e período de teste" },
      {
        ul: [
          [
            { strong: "Starter:" },
            " R$ 49,90/mês (US$ 12/mês ou € 12/mês) — até 100 documentos e 3 membros.",
          ],
          [
            { strong: "Pro:" },
            " R$ 149,90/mês (US$ 39/mês ou € 39/mês) — até 500 documentos e 10 membros.",
          ],
          [
            { strong: "Business:" },
            " R$ 399,90/mês (US$ 99/mês ou € 99/mês) — até 2.500 documentos e 30 membros.",
          ],
        ],
      },
      {
        p: [
          "A moeda da assinatura é a escolhida para a organização entre real (BRL), dólar (USD) e euro (EUR), conforme disponibilidade no checkout. Condições comerciais diferentes (por exemplo, plano Enterprise) valem apenas se acordadas por escrito.",
        ],
      },
      {
        p: [
          "Novas organizações começam com ",
          { strong: "14 dias de teste gratuito, sem necessidade de cartão" },
          ", com os limites do plano Pro durante o teste. Criar a conta e usar o teste não gera cobrança. Ao fim do teste, se nenhuma assinatura for contratada, o ambiente passa a ",
          { strong: "somente leitura" },
          ": os dados continuam salvos e consultáveis, mas não é possível criar ou editar registros até a assinatura ser ativada. Não apagamos os seus dados pelo simples fim do teste.",
        ],
      },
      {
        p: [
          "Se o uso atingir os limites do plano (documentos ou membros, incluindo convites pendentes), pode ser necessário arquivar registros, remover membros ou migrar para um plano maior para continuar incluindo itens.",
        ],
      },
      { h2: "5. Assinatura, cobrança e impostos" },
      {
        ul: [
          [
            "A assinatura é mensal e se renova automaticamente a cada ciclo, até ser cancelada, pelo preço do plano e da moeda contratados. A cobrança é processada pela Stripe, nas páginas dela (Checkout e portal de cobrança); os dados do meio de pagamento são inseridos diretamente na Stripe e nunca passam pelo Expirion.",
          ],
          [
            "Se você assinar durante o teste gratuito, a primeira cobrança ocorre ao fim do período de teste restante, conforme exibido no checkout.",
          ],
          [
            "Os preços exibidos podem não incluir tributos que, conforme a legislação aplicável ao cliente e ao local da contratação, devam ser acrescidos ou recolhidos pelo próprio cliente. [PREENCHER: definir, após revisão contábil, o tratamento de tributos e a emissão de nota fiscal para clientes no Brasil e no exterior.]",
          ],
          [
            "Podemos alterar preços e limites de planos para ciclos futuros, com aviso prévio por e-mail ou no serviço. A alteração não afeta o ciclo já pago; se você não concordar, pode cancelar antes da renovação seguinte.",
          ],
        ],
      },
      { h2: "6. Cancelamento, reembolso e falha de pagamento" },
      {
        ul: [
          [
            { strong: "Cancelamento:" },
            " o proprietário pode cancelar a qualquer momento no portal de cobrança acessível pelo painel (“Gerenciar assinatura e faturas”). O cancelamento vale a partir do próximo ciclo: o acesso completo continua até o fim do período já pago e, depois disso, o ambiente passa a somente leitura, sem apagar os dados. Cancelar a assinatura não exclui a conta nem a organização; para isso, veja ",
            { id: "dataDeletion", text: "Exclusão de dados" },
            ".",
          ],
          [
            { strong: "Reembolso:" },
            " como regra, valores de ciclos já iniciados não são reembolsáveis e não há reembolso proporcional pelo cancelamento no meio do ciclo. Isso não afasta os direitos garantidos pela legislação aplicável — inclusive, quando cabível, o direito de arrependimento do consumidor — nem a correção de cobrança indevida ou duplicada, que será estornada pelo mesmo meio de pagamento.",
          ],
          [
            { strong: "Falha de pagamento:" },
            " se uma cobrança falhar, o ambiente permanece em uso normal por uma ",
            { strong: "carência de 7 dias" },
            ", com aviso no painel. Persistindo a pendência após a carência, o ambiente passa a somente leitura (sem apagar dados) até a regularização pelo portal de cobrança.",
          ],
        ],
      },
      { h2: "7. Alertas e leitura assistida: auxílio, não garantia" },
      {
        p: [
          "Os alertas de vencimento são um auxílio à organização da sua rotina, ",
          { strong: "não uma garantia" },
          " de que nenhum prazo será perdido. O envio depende de fatores como: datas e responsáveis cadastrados corretamente, alertas habilitados nas configurações, e-mail válido e caixa de entrada acessível (o alerta pode cair em spam ou ser recusado pelo provedor do destinatário), disponibilidade da nossa infraestrutura e dos fornecedores de e-mail e demais serviços de terceiros.",
        ],
      },
      {
        p: [
          "Cabe exclusivamente ao cliente acompanhar os seus prazos, conferir as datas nas fontes oficiais (documentos, órgãos emissores, rótulos e contratos) e providenciar renovações, substituições ou descartes em tempo hábil. Da mesma forma, a leitura assistida de rótulos apenas sugere os campos identificados na imagem, com estimativa de legibilidade: confira sempre com o rótulo original antes de gravar ou usar qualquer dado.",
        ],
      },
      { h2: "8. Uso aceitável" },
      { p: ["Você concorda em não:"] },
      {
        ul: [
          ["usar o Expirion para fins ilícitos ou inserir dados que você não tem direito de tratar;"],
          [
            "tentar acessar contas, organizações ou dados de terceiros, nem contornar controles de acesso, limites de plano ou medidas de segurança;",
          ],
          [
            "sobrecarregar, interferir ou tentar comprometer a infraestrutura do serviço, inclusive por automação abusiva;",
          ],
          [
            "revender, sublicenciar ou disponibilizar o serviço a terceiros fora da sua organização, sem acordo escrito;",
          ],
          [
            "copiar, descompilar ou fazer engenharia reversa do serviço, exceto nos limites permitidos por lei; nem",
          ],
          ["usar o serviço para enviar spam ou comunicações não solicitadas a terceiros."],
        ],
      },
      { h2: "9. Disponibilidade e suporte" },
      {
        p: [
          "Trabalhamos para manter o Expirion disponível e seguro, mas o serviço é fornecido “como está” e pode sofrer interrupções por manutenção, falhas de fornecedores (hospedagem, banco de dados, e-mail, pagamentos e provedores de login) ou eventos fora do nosso controle razoável. Não garantimos disponibilidade ininterrupta nem um nível de serviço (SLA) específico, salvo se acordado por escrito. Podemos modificar, suspender ou descontinuar recursos, com aviso prévio razoável quando a mudança for relevante para o uso contratado.",
        ],
      },
      {
        p: [
          "O suporte é prestado pelo e-mail ",
          { emailSubject: "Suporte Expirion" },
          ". [PREENCHER: horário de atendimento e prazo alvo de primeira resposta, se forem assumidos.]",
        ],
      },
      { h2: "10. Propriedade intelectual" },
      {
        p: [
          "O Expirion, sua marca, interface, código e demais elementos do serviço pertencem à ISL Digital ou aos seus licenciadores. Estes Termos concedem apenas o direito de uso do serviço durante a vigência da conta/assinatura, sem transferência de propriedade intelectual. Sugestões e comentários que você nos enviar podem ser usados livremente para melhorar o serviço, sem obrigação de compensação.",
        ],
      },
      { h2: "11. Privacidade e proteção de dados" },
      {
        p: [
          "O tratamento de dados pessoais é descrito na ",
          { id: "privacy", text: "Política de Privacidade" },
          ", que lista os fornecedores (subprocessadores) utilizados. Em relação aos dados inseridos pela organização, ela atua como controladora e a ISL Digital como operadora, tratando esses dados apenas para prestar o serviço e seguindo as instruções do cliente manifestadas pelo uso da plataforma. Cada parte é responsável por cumprir a LGPD quanto às atividades sob seu controle, incluindo atender aos direitos dos titulares e comunicar incidentes quando a lei exigir.",
        ],
      },
      { h2: "12. Suspensão e encerramento" },
      {
        ul: [
          [
            "Podemos suspender ou encerrar o acesso, total ou parcialmente, em caso de violação destes Termos, uso que coloque em risco o serviço ou terceiros, exigência legal ou inadimplência persistente após a carência prevista na seção 6. Quando viável e não houver risco ou exigência legal em contrário, avisaremos antes e daremos oportunidade de correção.",
          ],
          [
            "Você pode deixar de usar o serviço a qualquer momento, cancelar a assinatura conforme a seção 6 e solicitar a exclusão da conta ou da organização conforme a página de ",
            { id: "dataDeletion", text: "Exclusão de dados" },
            ". Antes de excluir, exporte ou copie os registros de que precisar: a exclusão é definitiva, ressalvados os registros que devemos manter por obrigação legal ou para defesa de direitos.",
          ],
          [
            "O encerramento não afeta valores já devidos nem as cláusulas que, por natureza, devem sobreviver, como propriedade dos dados e intelectual, responsabilidades e lei aplicável.",
          ],
        ],
      },
      { h2: "13. Responsabilidades e limites" },
      {
        p: [
          "Na máxima extensão permitida pela legislação aplicável, a ISL Digital não responde por danos indiretos, lucros cessantes, perda de oportunidade ou prejuízos decorrentes de prazos perdidos, dados inseridos incorretamente pelo cliente, alertas não recebidos ou não lidos, decisões tomadas com base nos registros do serviço ou indisponibilidade de serviços de terceiros. Nossa responsabilidade total, relacionada ao serviço, fica limitada ao total pago pelo cliente nos 12 meses anteriores ao fato que der origem à reclamação.",
        ],
      },
      {
        p: [
          "Nada nestes Termos exclui ou limita responsabilidades que não possam ser excluídas ou limitadas por lei, incluindo as decorrentes de dolo, os direitos inderrogáveis do consumidor e as obrigações de proteção de dados pessoais. [PREENCHER: validar limites e redação desta seção em revisão jurídica.]",
        ],
      },
      { h2: "14. Alterações destes Termos" },
      {
        p: [
          "Podemos atualizar estes Termos para refletir mudanças no serviço ou na legislação. Alterações relevantes serão comunicadas por e-mail ou aviso no serviço com antecedência razoável e passarão a valer na data indicada na comunicação; o uso continuado após essa data significa concordância. Se você não concordar, pode cancelar a assinatura e encerrar o uso antes da vigência da nova versão.",
        ],
      },
      { h2: "15. Lei aplicável e foro" },
      {
        p: [
          "Estes Termos são regidos pela legislação brasileira. Fica eleito o foro da comarca de [PREENCHER: comarca da sede] para dirimir controvérsias, ressalvado o foro que a legislação aplicável assegure ao consumidor ou a outra parte protegida. Comunicações formais podem ser enviadas para ",
          { emailSubject: "Termos de Uso do Expirion" },
          ".",
        ],
      },
      {
        p: [
          "Veja também a ",
          { id: "privacy", text: "Política de Privacidade" },
          " e a página de ",
          { id: "dataDeletion", text: "Exclusão de dados" },
          ".",
        ],
      },
    ],
  },
  privacy: {
    metaTitle: "Política de Privacidade",
    metaDescription:
      "Como o Expirion trata dados pessoais, quais fornecedores utiliza e quais são os direitos do titular.",
    heading: "Política de Privacidade",
    updatedLabel: "Última atualização:",
    updatedDate: "20 de dezembro de 2026.",
    blocks: [
      {
        p: [
          "O Expirion é operado pela ISL Desenvolvimento e Tecnologia (ISL Digital), CNPJ [PREENCHER: CNPJ], com sede em [PREENCHER: endereço completo da sede]. Esta política explica, conforme a Lei Geral de Proteção de Dados Pessoais (Lei nº 13.709/2018 — LGPD), quais dados pessoais tratamos no site e no serviço, para quê, com quem eles são compartilhados e quais são os seus direitos. Ela deve ser lida junto com os ",
          { id: "terms", text: "Termos de Uso" },
          ".",
        ],
      },
      { h2: "1. Quem é responsável pelo tratamento" },
      {
        p: [
          "A ISL Digital é a ",
          { strong: "controladora" },
          " dos dados de conta, acesso, cobrança, suporte e segurança do Expirion. Já os registros que uma organização cliente insere no seu ambiente — por exemplo, documentos, responsáveis, contrapartes, produtos e lotes — são tratados pela ISL Digital como ",
          { strong: "operadora" },
          ", seguindo as instruções dessa organização, que é a controladora desses dados e decide o que incluir, quem pode acessá-los e por quanto tempo mantê-los.",
        ],
      },
      {
        p: [
          "Encarregado pelo tratamento de dados pessoais (DPO): [PREENCHER: nome do encarregado] — canal de contato: [PREENCHER: e-mail do encarregado]. Enquanto esse canal não é publicado, pedidos sobre privacidade podem ser enviados para ",
          { emailSubject: "Privacidade no Expirion" },
          ".",
        ],
      },
      { h2: "2. Dados que tratamos e para quê" },
      {
        ul: [
          [
            { strong: "Conta e acesso." },
            " Nome (quando informado), e-mail, identificador da conta, data de verificação do e-mail e registros de acesso. Usamos esses dados para criar e manter sua conta, autenticar você, enviar links e códigos de acesso e proteger o serviço. Se você definir uma senha, guardamos apenas uma representação protegida dela, nunca a senha em texto legível. Se você ativar a verificação em duas etapas (MFA), o segredo do autenticador é guardado de forma cifrada e os códigos de recuperação apenas como resumos (hashes). Se você cadastrar uma passkey, guardamos a chave pública correspondente — a chave privada e a sua biometria nunca saem do seu dispositivo.",
          ],
          [
            { strong: "Login por provedor externo." },
            " Quando você escolhe entrar ou vincular um provedor disponível (Google, Microsoft ou Facebook, conforme habilitados no serviço), recebemos os dados autorizados nesse fluxo, como o identificador da sua conta no provedor, nome e, quando o provedor o compartilha de forma verificada, o e-mail. Usamos esses dados somente para identificar ou vincular a sua conta no Expirion. Não recebemos a sua senha do provedor.",
          ],
          [
            { strong: "Organização e equipe." },
            " Nome da organização, país, fuso horário, moeda e idioma, membros e seus papéis (proprietário, administrador, editor e visualizador), convites enviados (e-mail convidado, papel e validade de 7 dias; guardamos apenas o resumo do token do convite) e registros de auditoria das ações realizadas no ambiente.",
          ],
          [
            { strong: "Registros inseridos pela organização." },
            " Documentos e seus dados (título, emissor, número, datas de emissão e vencimento, responsável), entidades e contrapartes, contratos, solicitações de documentos, produtos e lotes monitorados, arquivos e imagens enviados (por exemplo, fotos de rótulos) e leituras assistidas desses arquivos. Esses registros podem conter dados pessoais de terceiros indicados pela organização; cabe a ela ter base legal para incluí-los e informar essas pessoas, quando aplicável.",
          ],
          [
            { strong: "Alertas e mensagens transacionais." },
            " E-mails de acesso (link ou código), convites de equipe e alertas de vencimento de documentos e lotes, conforme as configurações da organização e os responsáveis definidos nela. São mensagens necessárias ao funcionamento do serviço, não publicidade. Registramos o envio (ou a falha) dos alertas para evitar duplicidades e investigar problemas.",
          ],
          [
            { strong: "Cobrança." },
            " Plano contratado, moeda, status e período da assinatura, identificadores de cliente e de assinatura no provedor de pagamentos e eventos de fatura (pagamento confirmado ou falho). ",
            { strong: "Os dados do seu cartão nunca passam pelo Expirion e não são armazenados por nós" },
            ": eles são inseridos diretamente nas páginas da Stripe (Checkout e portal de cobrança), que trata esses dados conforme a política dela.",
          ],
          [
            { strong: "Sessão, segurança e registros técnicos." },
            " Cookies estritamente necessários (veja a seção 6), registros técnicos de funcionamento e de falhas e controles de limite de envio de e-mails de acesso, usados para manter sua sessão, prevenir abuso e fraude e investigar incidentes.",
          ],
        ],
      },
      {
        p: [
          "Não vendemos dados pessoais e não os usamos para publicidade direcionada. Não solicitamos dados pessoais sensíveis para o uso do Expirion; se a organização inserir esse tipo de dado nos registros dela, ela é responsável por ter uma base legal adequada para isso.",
        ],
      },
      { h2: "3. Bases legais (LGPD)" },
      {
        ul: [
          [
            { strong: "Execução de contrato e procedimentos preliminares" },
            " (art. 7º, V): criar a conta, prestar o serviço, enviar alertas e convites, processar a assinatura e dar suporte.",
          ],
          [
            { strong: "Cumprimento de obrigação legal ou regulatória" },
            " (art. 7º, II): manter registros fiscais, contábeis e demais registros exigidos por lei.",
          ],
          [
            { strong: "Legítimo interesse" },
            " (art. 7º, IX): segurança da conta e da plataforma, prevenção de fraude e abuso, registros de auditoria e melhoria da confiabilidade do serviço, sempre com avaliação de impacto sobre os seus direitos.",
          ],
          [
            { strong: "Consentimento" },
            " (art. 7º, I), quando aplicável — por exemplo, ao autorizar o login por um provedor externo ou ao solicitar a leitura assistida de um rótulo. Você pode revogar o vínculo com o provedor a qualquer momento; a revogação não afeta os tratamentos já realizados.",
          ],
        ],
      },
      {
        p: [
          "Para os dados inseridos pela organização cliente, as bases legais são definidas por ela, na condição de controladora; a ISL Digital trata esses dados apenas para prestar o serviço contratado.",
        ],
      },
      { h2: "4. Fornecedores (subprocessadores) e compartilhamento" },
      {
        p: [
          "Compartilhamos dados apenas com os fornecedores necessários à operação do Expirion, cada um tratando os dados para a finalidade indicada e conforme os termos e a política de privacidade dele:",
        ],
      },
      {
        ul: [
          [
            { strong: "Vercel" },
            " — hospedagem da aplicação e registros técnicos de funcionamento.",
          ],
          [
            { strong: "Neon" },
            " — banco de dados, onde ficam contas, organizações, registros e arquivos enviados.",
          ],
          [
            { strong: "Resend" },
            " — envio dos e-mails transacionais: links e códigos de acesso, convites de equipe e alertas de vencimento.",
          ],
          [
            { strong: "Stripe" },
            " — checkout, portal de cobrança, processamento de pagamentos, faturas e gestão da assinatura. É a Stripe quem recebe e guarda os dados do meio de pagamento.",
          ],
          [
            { strong: "Google, Microsoft e Facebook" },
            " — somente quando você usa o login pelo provedor correspondente, nos termos da seção 2.",
          ],
          [
            { strong: "OpenAI" },
            " — somente quando um membro da organização solicita a leitura assistida de uma imagem de rótulo e esse recurso está habilitado: a imagem é enviada à OpenAI para extrair os campos visíveis (produto, fabricante, lote, datas e código de barras), com instrução de não armazenamento da solicitação. O resultado é uma sugestão que precisa ser conferida antes de ser gravada no cadastro.",
          ],
        ],
      },
      {
        p: [
          "Se a organização configurar um destino próprio para receber avisos de vencimento (webhook), os dados do alerta são enviados ao endereço indicado por ela, sob responsabilidade dela. Também podemos compartilhar dados quando exigido por lei, ordem judicial ou autoridade competente, e em uma eventual reorganização societária, sempre com aviso quando a lei o exigir.",
        ],
      },
      { h2: "5. Transferência internacional" },
      {
        p: [
          "Alguns dos fornecedores acima operam infraestrutura fora do Brasil, de modo que o tratamento pode envolver transferência internacional de dados pessoais. Nesses casos, buscamos fornecedores que assumam compromissos de proteção compatíveis com a LGPD e adotamos as garantias previstas no art. 33 da LGPD, como as necessárias à execução do contrato com você. [PREENCHER: confirmar, após revisão jurídica, o mecanismo de transferência aplicável a cada fornecedor.]",
        ],
      },
      { h2: "6. Cookies" },
      {
        p: [
          "Usamos somente cookies estritamente necessários: o cookie de sessão que mantém você autenticado (sessões de até 7 dias), cookies temporários de segurança dos fluxos de login por provedor, código por e-mail, passkey e vínculo de conta. ",
          {
            strong:
              "Não usamos cookies de analytics, publicidade ou rastreamento entre sites",
          },
          " na versão atual do Expirion. Como esses cookies são indispensáveis ao acesso, bloqueá-los no navegador pode impedir o login.",
        ],
      },
      { h2: "7. Retenção" },
      {
        ul: [
          [
            { strong: "Conta e organização:" },
            " enquanto a conta ou a organização estiver ativa. Encerrar ou cancelar a assinatura não apaga os dados: sem assinatura vigente, o ambiente pode ficar em modo somente leitura, com os dados preservados, até que a exclusão seja solicitada (veja ",
            { id: "dataDeletion", text: "Exclusão de dados" },
            ").",
          ],
          [
            { strong: "Itens temporários:" },
            " links de acesso expiram em 15 minutos e são de uso único; códigos de acesso, desafios de passkey e convites de equipe expiram nos prazos indicados em cada fluxo (convites, em 7 dias) e são descartados ou invalidados após o uso ou o vencimento.",
          ],
          [
            { strong: "Registros mantidos por obrigação ou defesa de direitos:" },
            " dados de cobrança e registros fiscais e contábeis são mantidos pelos prazos exigidos pela legislação aplicável; registros de segurança e auditoria, pelo tempo necessário à investigação de incidentes e ao exercício regular de direitos.",
          ],
          [
            { strong: "Cópias de segurança (backups):" },
            " dados excluídos podem permanecer em backups até serem sobrescritos no ciclo normal de retenção dos backups. [PREENCHER: prazo do ciclo de backups.]",
          ],
        ],
      },
      { h2: "8. Seus direitos como titular" },
      { p: ["Nos termos do art. 18 da LGPD, você pode solicitar, a qualquer momento:"] },
      {
        ul: [
          ["confirmação da existência de tratamento e acesso aos seus dados;"],
          ["correção de dados incompletos, inexatos ou desatualizados;"],
          [
            "anonimização, bloqueio ou eliminação de dados desnecessários, excessivos ou tratados em desconformidade com a LGPD;",
          ],
          [
            "portabilidade dos dados, observados os segredos comercial e industrial e a regulamentação da ANPD;",
          ],
          [
            "eliminação dos dados tratados com o seu consentimento, ressalvadas as hipóteses de conservação previstas em lei;",
          ],
          ["informação sobre as entidades com as quais compartilhamos seus dados;"],
          [
            "informação sobre a possibilidade de não fornecer consentimento e as consequências disso;",
          ],
          ["revogação do consentimento, quando essa for a base do tratamento;"],
          [
            "oposição a tratamento realizado com base em outra hipótese legal, em caso de descumprimento da LGPD; e",
          ],
          [
            "revisão de decisões tomadas unicamente com base em tratamento automatizado que afetem seus interesses. O Expirion não toma decisões desse tipo sobre você: a leitura assistida de rótulos apenas sugere campos para conferência humana.",
          ],
        ],
      },
      {
        p: [
          "Para exercer esses direitos, escreva para ",
          { emailSubject: "Privacidade no Expirion" },
          ". Podemos confirmar a sua identidade antes de atender ao pedido, para proteger a sua conta. Para dados inseridos pela sua organização, o pedido pode precisar ser tratado pelo responsável por essa organização, na condição de controladora; nesse caso, orientaremos você e apoiaremos a organização no atendimento. Você também pode peticionar à Autoridade Nacional de Proteção de Dados (ANPD).",
        ],
      },
      { h2: "9. Segurança" },
      {
        p: [
          "Adotamos medidas técnicas e administrativas para proteger os dados, como controle de acesso por papéis dentro de cada organização, isolamento entre organizações, senhas guardadas apenas como representação protegida, segredo de MFA cifrado, tokens de convite guardados como resumo e limitação de tentativas de acesso. Nenhum sistema é totalmente imune a incidentes; se ocorrer um incidente de segurança com risco ou dano relevante, comunicaremos os afetados e a ANPD conforme a LGPD.",
        ],
      },
      { h2: "10. Público do serviço" },
      {
        p: [
          "O Expirion é um serviço voltado a empresas e profissionais e não é dirigido a crianças e adolescentes. Se identificarmos dados de menores tratados sem a base adequada, adotaremos as providências cabíveis.",
        ],
      },
      { h2: "11. Alterações desta política" },
      {
        p: [
          "Podemos atualizar esta política para refletir mudanças no serviço, nos fornecedores ou na legislação. Alterações relevantes serão comunicadas por e-mail ou aviso no serviço, com a nova data de atualização indicada no topo desta página. O uso continuado do Expirion após a vigência da nova versão significa ciência das alterações, sem prejuízo dos direitos que a lei garante a você.",
        ],
      },
      { h2: "12. Contato" },
      {
        p: [
          "Dúvidas ou pedidos sobre privacidade: ",
          { emailSubject: "Privacidade no Expirion" },
          ". Veja também ",
          { id: "dataDeletion", text: "como solicitar a exclusão de dados" },
          " e os ",
          { id: "terms", text: "Termos de Uso" },
          ".",
        ],
      },
    ],
  },
  dataDeletion: {
    metaTitle: "Exclusão de dados",
    metaDescription:
      "Como solicitar a exclusão da sua conta ou da sua organização no Expirion, o que é apagado, o que é mantido e em quais prazos respondemos.",
    heading: "Exclusão de dados do Expirion",
    updatedLabel: "Última atualização:",
    updatedDate: "20 de dezembro de 2026.",
    blocks: [
      {
        p: [
          "Você pode solicitar a exclusão da sua ",
          { strong: "conta pessoal" },
          ", da sua ",
          { strong: "organização" },
          " ou apenas dos dados associados a um ",
          { strong: "login por provedor externo" },
          " (Google, Microsoft ou Facebook). Cancelar a assinatura, por si só, não exclui dados: sem assinatura vigente, o ambiente fica em somente leitura e os registros continuam salvos até que a exclusão seja solicitada. Esta página explica a diferença entre os pedidos, como fazê-los e o que acontece depois.",
        ],
      },
      { h2: "Conta pessoal × organização" },
      {
        ul: [
          [
            { strong: "Excluir a conta pessoal" },
            " apaga o seu acesso ao Expirion e os dados ligados à sua conta (veja abaixo). Se você participa de organizações de outras pessoas ou empresas, excluir a sua conta encerra o seu acesso a elas, mas ",
            { strong: "não apaga os registros dessas organizações" },
            ", que continuam responsáveis pelo próprio ambiente.",
          ],
          [
            { strong: "Excluir a organização" },
            " apaga o ambiente inteiro: documentos, contratos, produtos, lotes, arquivos, convites e demais registros daquela organização, encerrando o acesso de todos os membros. Esse pedido só pode ser feito pelo ",
            { strong: "proprietário" },
            " da organização ou por representante com poderes para tanto. Se você é membro e quer apagar registros da sua empresa, fale com o proprietário ou administrador dela.",
          ],
          [
            "Se você é o ",
            { strong: "único proprietário" },
            " de uma organização e quer excluir só a sua conta, antes transfira a propriedade para outro membro ou solicite também a exclusão da organização — caso contrário, ela ficaria sem responsável pela assinatura e pelos dados.",
          ],
          [
            { strong: "Desvincular um login externo" },
            " (Google, Microsoft ou Facebook) remove apenas esse meio de acesso e os dados recebidos do provedor para o vínculo, mantendo a conta e os demais acessos. Revogar a autorização nas configurações do provedor interrompe o vínculo futuro, mas não apaga os dados já recebidos pelo Expirion; para apagá-los, use o procedimento abaixo.",
          ],
        ],
      },
      { h2: "Como solicitar" },
      {
        ol: [
          [
            "Escreva para ",
            { emailSubject: "Exclusão de dados do Expirion" },
            " com o assunto ",
            { strong: "Exclusão de dados do Expirion" },
            ", de preferência a partir do e-mail da sua conta.",
          ],
          [
            "Informe o e-mail usado no Expirion e o que você quer excluir: a conta pessoal, uma organização (informe o nome dela) ou somente o vínculo com um provedor de login. Nunca envie sua senha, códigos de acesso, códigos de recuperação ou o segredo da verificação em duas etapas.",
          ],
          [
            "Antes de excluir uma organização, exporte ou copie os registros de que precisar (relatórios em CSV estão disponíveis nas telas correspondentes) e, se houver assinatura ativa, cancele-a no portal de cobrança pelo painel — a exclusão dos dados não substitui o cancelamento da cobrança, e podemos pedir que ele seja feito antes de concluir a exclusão da organização.",
          ],
          [
            "Responderemos pelo mesmo canal e poderemos confirmar a sua identidade e, no caso de organização, os seus poderes de representação, antes de processar o pedido. Isso protege a sua conta contra pedidos feitos por terceiros.",
          ],
        ],
      },
      { h2: "Prazos de resposta" },
      {
        ul: [
          [
            "Confirmamos o recebimento do pedido em até ",
            { strong: "5 dias úteis" },
            ".",
          ],
          [
            "Concluímos a exclusão, ou respondemos de forma fundamentada se algo precisar ser mantido ou se o pedido não puder ser atendido, em até ",
            { strong: "15 dias corridos" },
            " a partir da confirmação da identidade e das informações necessárias. Pedidos complexos ou que dependam de terceiros podem exigir prazo maior; nesse caso, avisaremos o motivo e a nova previsão dentro do prazo inicial.",
          ],
        ],
      },
      { h2: "O que é apagado" },
      {
        ul: [
          [
            { strong: "Conta pessoal:" },
            " nome e e-mail do perfil, senha (representação protegida), segredo e códigos de recuperação da verificação em duas etapas, passkeys cadastradas, sessões ativas, vínculos com provedores de login e suas participações (memberships) nas organizações. Registros de auditoria que apontam para a sua conta são apagados ou anonimizados, conforme o caso.",
          ],
          [
            { strong: "Organização:" },
            " os dados do ambiente — documentos, categorias, entidades, contratos, solicitações, produtos, lotes, ações e arquivos enviados, leituras assistidas de rótulos, convites de equipe, configurações de alertas, histórico de avisos enviados e registros de auditoria da organização — além do encerramento do acesso de todos os membros àquele ambiente. As contas pessoais dos membros não são apagadas por esse pedido.",
          ],
          [
            { strong: "Vínculo com provedor de login:" },
            " o identificador e os dados recebidos daquele provedor para identificar ou vincular a sua conta.",
          ],
        ],
      },
      { p: ["A exclusão é definitiva e não pode ser desfeita depois de concluída."] },
      { h2: "O que pode ser mantido, e por quê" },
      {
        ul: [
          [
            { strong: "Registros de cobrança, fiscais e contábeis" },
            " (por exemplo, faturas e histórico da assinatura), pelos prazos exigidos pela legislação aplicável. A Stripe, como processadora de pagamentos, mantém os registros dela conforme a política e as obrigações legais dela; dados do meio de pagamento nunca passaram pelo Expirion.",
          ],
          [
            { strong: "Registros de segurança" },
            " necessários para investigar incidentes, prevenir fraude e abuso e exercer direitos em processos administrativos ou judiciais, pelo tempo necessário a essas finalidades.",
          ],
          [
            { strong: "Cópias de segurança (backups)" },
            ", até serem sobrescritas no ciclo normal de retenção. [PREENCHER: prazo do ciclo de backups.] Durante esse período, os dados em backup não são usados para nenhuma outra finalidade.",
          ],
          [
            { strong: "Dados de outras organizações e de outros membros" },
            ", que não são afetados pelo seu pedido, e dados anonimizados que não permitam identificar você.",
          ],
        ],
      },
      {
        p: [
          "Se algum registro precisar ser mantido, a nossa resposta ao pedido informará o que foi mantido e o motivo, conforme a LGPD. Para outros direitos do titular (acesso, correção, portabilidade etc.), veja a ",
          { id: "privacy", text: "Política de Privacidade" },
          ".",
        ],
      },
      {
        p: [
          { id: "privacy", text: "Consultar a Política de Privacidade" },
          " · ",
          { id: "terms", text: "Consultar os Termos de Uso" },
        ],
      },
    ],
  },
} as const;

export type LegalCopy = Widen<typeof ptBR>;
export type LegalDocCopy = LegalCopy[LegalDocId];

const en: LegalCopy = {
  terms: {
    metaTitle: "Terms of Use",
    metaDescription:
      "Expirion terms of use: the service, accounts, plans, trial, billing, cancellation, responsibilities and limits.",
    heading: "Expirion Terms of Use",
    updatedLabel: "Last updated:",
    updatedDate: "December 20, 2026.",
    blocks: [
      {
        p: [
          "These Terms of Use govern access to and use of Expirion, an expiry-tracking service operated by ISL Desenvolvimento e Tecnologia (ISL Digital), CNPJ [TO COMPLETE: CNPJ (Brazilian company registration number)], headquartered at [TO COMPLETE: full registered office address], contact ",
          { emailSubject: "Expirion Terms of Use" },
          ". By creating an account, accepting a team invitation or using the service, you agree to these Terms and to the ",
          { id: "privacy", text: "Privacy Policy" },
          ". If you use Expirion on behalf of a company or organization, you represent that you have the authority to represent it and bind it to these Terms; in that case, the “customer” is that organization.",
        ],
      },
      { h2: "1. The service" },
      {
        p: [
          "Expirion is a multi-company platform (SaaS) for registering and tracking the expiry dates of documents, contracts, products and batches, organizing assignees and teams, and receiving email alerts according to each organization's settings. Features may vary by plan and evolve over time.",
        ],
      },
      {
        p: [
          "Expirion is an organization and reminder tool. It ",
          { strong: "is not" },
          " legal, accounting, regulatory, health or any other kind of advice, it does not replace your organization's official systems and controls, and it does not decide for you what to renew, discard, waive or use.",
        ],
      },
      { h2: "2. Account, access and team" },
      {
        ul: [
          [
            "Your account is personal and non-transferable. You are responsible for keeping access to your email and your authentication methods (email link or code, password, two-step verification, passkey or external provider login, as available) and for all activity carried out with your account. Notify us immediately if you suspect unauthorized access.",
          ],
          [
            "Within each organization, members have roles with distinct permissions: owner, administrator, editor and viewer. Only the owner manages the subscription and billing, transfers ownership and deletes the organization. Team invitations are sent to the email address provided, are valid for 7 days, can only be accepted by whoever controls that email address, and count toward the plan's member limit while pending.",
          ],
          [
            "The customer is responsible for managing who has access to its workspace, assigning appropriate roles and promptly removing anyone who no longer needs access.",
          ],
          [
            "You must provide accurate information and keep it up to date, including a valid email address for access, alerts and communications about your account and billing.",
          ],
        ],
      },
      { h2: "3. Customer data" },
      {
        p: [
          "The data and files the customer enters into Expirion remain the customer's. You grant us a limited, non-exclusive, royalty-free license to host, process, display and transmit that data only to the extent necessary to operate, protect and support the service — for example, storing records, generating alerts, sending emails to assignees and, when requested, sending a label image for assisted reading.",
        ],
      },
      {
        p: [
          "The customer is responsible for the accuracy and lawfulness of the data entered, for having the rights and legal bases needed to include it (including third parties' personal data) and for checking dates and information before acting on them. We recommend keeping your own copies of important records; reports can be exported as CSV on the screens where that feature is available.",
        ],
      },
      { h2: "4. Plans, limits and trial period" },
      {
        ul: [
          [
            { strong: "Starter:" },
            " R$49.90/month (US$12/month or €12/month) — up to 100 documents and 3 members.",
          ],
          [
            { strong: "Pro:" },
            " R$149.90/month (US$39/month or €39/month) — up to 500 documents and 10 members.",
          ],
          [
            { strong: "Business:" },
            " R$399.90/month (US$99/month or €99/month) — up to 2,500 documents and 30 members.",
          ],
        ],
      },
      {
        p: [
          "The subscription currency is the one chosen for the organization among Brazilian real (BRL), US dollar (USD) and euro (EUR), subject to availability at checkout. Different commercial terms (for example, an Enterprise plan) apply only if agreed in writing.",
        ],
      },
      {
        p: [
          "New organizations start with a ",
          { strong: "14-day free trial, no card required" },
          ", with the Pro plan limits during the trial. Creating an account and using the trial does not result in any charge. At the end of the trial, if no subscription is purchased, the workspace becomes ",
          { strong: "read-only" },
          ": the data remains saved and viewable, but records cannot be created or edited until a subscription is activated. We do not delete your data simply because the trial ends.",
        ],
      },
      {
        p: [
          "If usage reaches the plan limits (documents or members, including pending invitations), it may be necessary to archive records, remove members or move to a larger plan in order to keep adding items.",
        ],
      },
      { h2: "5. Subscription, billing and taxes" },
      {
        ul: [
          [
            "The subscription is monthly and renews automatically each cycle, until cancelled, at the price of the contracted plan and currency. Billing is processed by Stripe, on its pages (Checkout and billing portal); payment method details are entered directly with Stripe and never pass through Expirion.",
          ],
          [
            "If you subscribe during the free trial, the first charge occurs at the end of the remaining trial period, as shown at checkout.",
          ],
          [
            "Displayed prices may not include taxes that, under the law applicable to the customer and the place of contracting, must be added or collected by the customer itself. [TO COMPLETE: define, after accounting review, the tax treatment and invoice issuance for customers in Brazil and abroad.]",
          ],
          [
            "We may change plan prices and limits for future cycles, with prior notice by email or in the service. The change does not affect the cycle already paid for; if you do not agree, you may cancel before the next renewal.",
          ],
        ],
      },
      { h2: "6. Cancellation, refunds and payment failure" },
      {
        ul: [
          [
            { strong: "Cancellation:" },
            " the owner may cancel at any time in the billing portal accessible from the dashboard (“Manage subscription and invoices”). Cancellation takes effect from the next cycle: full access continues until the end of the period already paid for and, after that, the workspace becomes read-only, without deleting the data. Cancelling the subscription does not delete the account or the organization; for that, see ",
            { id: "dataDeletion", text: "Data deletion" },
            ".",
          ],
          [
            { strong: "Refunds:" },
            " as a rule, amounts for cycles already started are non-refundable and there is no pro-rata refund for cancelling mid-cycle. This does not affect rights guaranteed by applicable law — including, where applicable, the consumer's right of withdrawal — or the correction of an undue or duplicate charge, which will be refunded through the same payment method.",
          ],
          [
            { strong: "Payment failure:" },
            " if a charge fails, the workspace remains in normal use for a ",
            { strong: "7-day grace period" },
            ", with a notice in the dashboard. If the amount remains outstanding after the grace period, the workspace becomes read-only (without deleting data) until it is settled through the billing portal.",
          ],
        ],
      },
      { h2: "7. Alerts and assisted reading: an aid, not a guarantee" },
      {
        p: [
          "Expiry alerts are an aid to organizing your routine, ",
          { strong: "not a guarantee" },
          " that no deadline will be missed. Delivery depends on factors such as: dates and assignees registered correctly, alerts enabled in the settings, a valid email address and an accessible inbox (the alert may land in spam or be rejected by the recipient's provider), and the availability of our infrastructure and of email providers and other third-party services.",
        ],
      },
      {
        p: [
          "It is solely the customer's responsibility to track its deadlines, check dates against official sources (documents, issuing authorities, labels and contracts) and arrange renewals, replacements or disposals in good time. Likewise, assisted label reading only suggests the fields identified in the image, with a legibility estimate: always check against the original label before saving or using any data.",
        ],
      },
      { h2: "8. Acceptable use" },
      { p: ["You agree not to:"] },
      {
        ul: [
          ["use Expirion for unlawful purposes or enter data you have no right to process;"],
          [
            "attempt to access third parties' accounts, organizations or data, or circumvent access controls, plan limits or security measures;",
          ],
          [
            "overload, interfere with or attempt to compromise the service infrastructure, including through abusive automation;",
          ],
          [
            "resell, sublicense or make the service available to third parties outside your organization, without a written agreement;",
          ],
          [
            "copy, decompile or reverse engineer the service, except within the limits permitted by law; or",
          ],
          ["use the service to send spam or unsolicited communications to third parties."],
        ],
      },
      { h2: "9. Availability and support" },
      {
        p: [
          "We work to keep Expirion available and secure, but the service is provided “as is” and may be interrupted by maintenance, provider failures (hosting, database, email, payments and login providers) or events beyond our reasonable control. We do not guarantee uninterrupted availability or a specific service level (SLA), unless agreed in writing. We may modify, suspend or discontinue features, with reasonable prior notice when the change is relevant to the contracted use.",
        ],
      },
      {
        p: [
          "Support is provided by email at ",
          { emailSubject: "Expirion Support" },
          ". [TO COMPLETE: support hours and target first-response time, if any are committed to.]",
        ],
      },
      { h2: "10. Intellectual property" },
      {
        p: [
          "Expirion, its brand, interface, code and other elements of the service belong to ISL Digital or its licensors. These Terms grant only the right to use the service while the account/subscription is in effect, without any transfer of intellectual property. Suggestions and comments you send us may be used freely to improve the service, with no obligation of compensation.",
        ],
      },
      { h2: "11. Privacy and data protection" },
      {
        p: [
          "The processing of personal data is described in the ",
          { id: "privacy", text: "Privacy Policy" },
          ", which lists the providers (sub-processors) used. In relation to data entered by the organization, it acts as controller and ISL Digital as processor, processing that data only to provide the service and following the customer's instructions as expressed through use of the platform. Each party is responsible for complying with the LGPD (Brazilian General Data Protection Law) in the activities under its control, including honoring data subject rights and reporting incidents when the law requires.",
        ],
      },
      { h2: "12. Suspension and termination" },
      {
        ul: [
          [
            "We may suspend or terminate access, in whole or in part, in the event of a breach of these Terms, use that puts the service or third parties at risk, a legal requirement, or persistent non-payment after the grace period set out in section 6. Where feasible and there is no risk or contrary legal requirement, we will give prior notice and an opportunity to cure.",
          ],
          [
            "You may stop using the service at any time, cancel the subscription as set out in section 6 and request deletion of the account or organization as described on the ",
            { id: "dataDeletion", text: "Data deletion" },
            " page. Before deleting, export or copy the records you need: deletion is permanent, except for records we must keep due to a legal obligation or to defend our rights.",
          ],
          [
            "Termination does not affect amounts already due or clauses that by their nature should survive, such as data and intellectual property ownership, responsibilities and governing law.",
          ],
        ],
      },
      { h2: "13. Responsibilities and limits" },
      {
        p: [
          "To the maximum extent permitted by applicable law, ISL Digital is not liable for indirect damages, lost profits, loss of opportunity or losses arising from missed deadlines, data entered incorrectly by the customer, alerts not received or not read, decisions made based on the service's records, or unavailability of third-party services. Our total liability in connection with the service is limited to the total amount paid by the customer in the 12 months preceding the event giving rise to the claim.",
        ],
      },
      {
        p: [
          "Nothing in these Terms excludes or limits liabilities that cannot be excluded or limited by law, including those arising from willful misconduct, non-waivable consumer rights and personal data protection obligations. [TO COMPLETE: validate the limits and wording of this section in a legal review.]",
        ],
      },
      { h2: "14. Changes to these Terms" },
      {
        p: [
          "We may update these Terms to reflect changes in the service or in the law. Material changes will be communicated by email or by a notice in the service with reasonable advance notice and will take effect on the date indicated in the communication; continued use after that date means acceptance. If you do not agree, you may cancel the subscription and stop using the service before the new version takes effect.",
        ],
      },
      { h2: "15. Governing law and venue" },
      {
        p: [
          "These Terms are governed by Brazilian law. The courts of the judicial district (comarca) of [TO COMPLETE: judicial district (comarca) of the registered office] are elected to resolve disputes, except for any venue that applicable law guarantees to the consumer or another protected party. Formal communications may be sent to ",
          { emailSubject: "Expirion Terms of Use" },
          ".",
        ],
      },
      {
        p: [
          "See also the ",
          { id: "privacy", text: "Privacy Policy" },
          " and the ",
          { id: "dataDeletion", text: "Data deletion" },
          " page.",
        ],
      },
    ],
  },
  privacy: {
    metaTitle: "Privacy Policy",
    metaDescription:
      "How Expirion processes personal data, which providers it uses and what rights data subjects have.",
    heading: "Privacy Policy",
    updatedLabel: "Last updated:",
    updatedDate: "December 20, 2026.",
    blocks: [
      {
        p: [
          "Expirion is operated by ISL Desenvolvimento e Tecnologia (ISL Digital), CNPJ [TO COMPLETE: CNPJ (Brazilian company registration number)], headquartered at [TO COMPLETE: full registered office address]. This policy explains, in accordance with the Brazilian General Data Protection Law (Law No. 13,709/2018 — LGPD), what personal data we process on the website and in the service, for what purposes, with whom it is shared and what your rights are. It should be read together with the ",
          { id: "terms", text: "Terms of Use" },
          ".",
        ],
      },
      { h2: "1. Who is responsible for the processing" },
      {
        p: [
          "ISL Digital is the ",
          { strong: "controller" },
          " of Expirion account, access, billing, support and security data. Records that a customer organization enters into its workspace — for example, documents, assignees, counterparties, products and batches — are processed by ISL Digital as ",
          { strong: "processor" },
          ", following that organization's instructions; the organization is the controller of that data and decides what to include, who may access it and how long to keep it.",
        ],
      },
      {
        p: [
          "Data protection officer (DPO): [TO COMPLETE: name of the data protection officer] — contact channel: [TO COMPLETE: data protection officer's email]. Until that channel is published, privacy requests may be sent to ",
          { emailSubject: "Privacy at Expirion" },
          ".",
        ],
      },
      { h2: "2. Data we process and why" },
      {
        ul: [
          [
            { strong: "Account and access." },
            " Name (when provided), email, account identifier, email verification date and access records. We use this data to create and maintain your account, authenticate you, send access links and codes and protect the service. If you set a password, we store only a protected representation of it, never the password in readable text. If you enable two-step verification (MFA), the authenticator secret is stored encrypted and recovery codes only as hashes. If you register a passkey, we store the corresponding public key — the private key and your biometrics never leave your device.",
          ],
          [
            { strong: "External provider login." },
            " When you choose to sign in or link an available provider (Google, Microsoft or Facebook, as enabled in the service), we receive the data authorized in that flow, such as your account identifier with the provider, name and, when the provider shares it in verified form, your email. We use this data only to identify or link your Expirion account. We do not receive your provider password.",
          ],
          [
            { strong: "Organization and team." },
            " Organization name, country, time zone, currency and language, members and their roles (owner, administrator, editor and viewer), invitations sent (invited email, role and 7-day validity; we store only a hash of the invitation token) and audit records of actions taken in the workspace.",
          ],
          [
            { strong: "Records entered by the organization." },
            " Documents and their data (title, issuer, number, issue and expiry dates, assignee), entities and counterparties, contracts, document requests, monitored products and batches, uploaded files and images (for example, label photos) and assisted readings of those files. These records may contain personal data of third parties designated by the organization; it is up to the organization to have a legal basis to include them and to inform those individuals, where applicable.",
          ],
          [
            { strong: "Alerts and transactional messages." },
            " Access emails (link or code), team invitations and expiry alerts for documents and batches, according to the organization's settings and the assignees defined in it. These are messages necessary for the service to work, not advertising. We record alert sending (or failure) to avoid duplicates and investigate problems.",
          ],
          [
            { strong: "Billing." },
            " Contracted plan, currency, subscription status and period, customer and subscription identifiers with the payment provider and invoice events (payment confirmed or failed). ",
            {
              strong:
                "Your card details never pass through Expirion and are not stored by us",
            },
            ": they are entered directly on Stripe's pages (Checkout and billing portal), which processes that data under its own policy.",
          ],
          [
            { strong: "Session, security and technical records." },
            " Strictly necessary cookies (see section 6), technical operation and failure records and rate-limit controls for sending access emails, used to maintain your session, prevent abuse and fraud and investigate incidents.",
          ],
        ],
      },
      {
        p: [
          "We do not sell personal data and do not use it for targeted advertising. We do not request sensitive personal data for using Expirion; if the organization enters that kind of data in its records, it is responsible for having an adequate legal basis for doing so.",
        ],
      },
      { h2: "3. Legal bases (LGPD)" },
      {
        ul: [
          [
            { strong: "Performance of a contract and preliminary procedures" },
            " (Art. 7, V): creating the account, providing the service, sending alerts and invitations, processing the subscription and providing support.",
          ],
          [
            { strong: "Compliance with a legal or regulatory obligation" },
            " (Art. 7, II): keeping tax, accounting and other records required by law.",
          ],
          [
            { strong: "Legitimate interest" },
            " (Art. 7, IX): account and platform security, fraud and abuse prevention, audit records and improving the service's reliability, always assessing the impact on your rights.",
          ],
          [
            { strong: "Consent" },
            " (Art. 7, I), where applicable — for example, when authorizing login through an external provider or requesting assisted label reading. You may revoke the link with the provider at any time; revocation does not affect processing already carried out.",
          ],
        ],
      },
      {
        p: [
          "For data entered by the customer organization, the legal bases are defined by it, as controller; ISL Digital processes that data only to provide the contracted service.",
        ],
      },
      { h2: "4. Providers (sub-processors) and sharing" },
      {
        p: [
          "We share data only with the providers necessary to operate Expirion, each processing the data for the stated purpose and under its own terms and privacy policy:",
        ],
      },
      {
        ul: [
          [
            { strong: "Vercel" },
            " — application hosting and technical operation records.",
          ],
          [
            { strong: "Neon" },
            " — database, where accounts, organizations, records and uploaded files are kept.",
          ],
          [
            { strong: "Resend" },
            " — sending transactional emails: access links and codes, team invitations and expiry alerts.",
          ],
          [
            { strong: "Stripe" },
            " — checkout, billing portal, payment processing, invoices and subscription management. Stripe is who receives and stores payment method details.",
          ],
          [
            { strong: "Google, Microsoft and Facebook" },
            " — only when you use login through the corresponding provider, under section 2.",
          ],
          [
            { strong: "OpenAI" },
            " — only when a member of the organization requests assisted reading of a label image and that feature is enabled: the image is sent to OpenAI to extract the visible fields (product, manufacturer, batch, dates and barcode), with an instruction not to store the request. The result is a suggestion that must be checked before being saved to the record.",
          ],
        ],
      },
      {
        p: [
          "If the organization sets up its own destination to receive expiry notices (webhook), the alert data is sent to the address it indicates, under its responsibility. We may also share data when required by law, court order or a competent authority, and in a possible corporate reorganization, always with notice when the law requires it.",
        ],
      },
      { h2: "5. International transfers" },
      {
        p: [
          "Some of the providers above operate infrastructure outside Brazil, so processing may involve international transfers of personal data. In those cases, we seek providers that assume protection commitments compatible with the LGPD and adopt the safeguards set out in Art. 33 of the LGPD, such as those necessary to perform the contract with you. [TO COMPLETE: confirm, after legal review, the transfer mechanism applicable to each provider.]",
        ],
      },
      { h2: "6. Cookies" },
      {
        p: [
          "We use only strictly necessary cookies: the session cookie that keeps you authenticated (sessions of up to 7 days), temporary security cookies for provider login, email code, passkey and account-linking flows. ",
          {
            strong:
              "We do not use analytics, advertising or cross-site tracking cookies",
          },
          " in the current version of Expirion. As these cookies are essential for access, blocking them in your browser may prevent login.",
        ],
      },
      { h2: "7. Retention" },
      {
        ul: [
          [
            { strong: "Account and organization:" },
            " while the account or organization is active. Ending or cancelling the subscription does not delete the data: without an active subscription, the workspace may remain in read-only mode, with data preserved, until deletion is requested (see ",
            { id: "dataDeletion", text: "Data deletion" },
            ").",
          ],
          [
            { strong: "Temporary items:" },
            " access links expire in 15 minutes and are single-use; access codes, passkey challenges and team invitations expire within the periods indicated in each flow (invitations, in 7 days) and are discarded or invalidated after use or expiry.",
          ],
          [
            { strong: "Records kept due to an obligation or to defend rights:" },
            " billing data and tax and accounting records are kept for the periods required by applicable law; security and audit records, for as long as necessary to investigate incidents and regularly exercise rights.",
          ],
          [
            { strong: "Backups:" },
            " deleted data may remain in backups until overwritten in the normal backup retention cycle. [TO COMPLETE: backup cycle period.]",
          ],
        ],
      },
      { h2: "8. Your rights as a data subject" },
      {
        p: [
          "Under Art. 18 of the LGPD, you may request, at any time:",
        ],
      },
      {
        ul: [
          ["confirmation of whether processing exists and access to your data;"],
          ["correction of incomplete, inaccurate or outdated data;"],
          [
            "anonymization, blocking or deletion of unnecessary or excessive data, or data processed in breach of the LGPD;",
          ],
          [
            "data portability, subject to trade and industrial secrets and ANPD (Brazilian National Data Protection Authority) regulation;",
          ],
          [
            "deletion of data processed with your consent, except for the retention cases provided by law;",
          ],
          ["information about the entities with which we share your data;"],
          [
            "information about the possibility of not providing consent and the consequences of that;",
          ],
          ["revocation of consent, where that is the basis for the processing;"],
          [
            "objection to processing carried out on another legal basis, in the event of a breach of the LGPD; and",
          ],
          [
            "review of decisions taken solely on the basis of automated processing that affect your interests. Expirion does not make decisions of this kind about you: assisted label reading only suggests fields for human checking.",
          ],
        ],
      },
      {
        p: [
          "To exercise these rights, write to ",
          { emailSubject: "Privacy at Expirion" },
          ". We may confirm your identity before fulfilling the request, to protect your account. For data entered by your organization, the request may need to be handled by the person responsible for that organization, as controller; in that case, we will guide you and support the organization in responding. You may also petition the ANPD (Brazilian National Data Protection Authority).",
        ],
      },
      { h2: "9. Security" },
      {
        p: [
          "We adopt technical and administrative measures to protect data, such as role-based access control within each organization, isolation between organizations, passwords stored only as a protected representation, encrypted MFA secret, invitation tokens stored as hashes and access attempt limits. No system is entirely immune to incidents; if a security incident with relevant risk or harm occurs, we will notify those affected and the ANPD in accordance with the LGPD.",
        ],
      },
      { h2: "10. Who the service is for" },
      {
        p: [
          "Expirion is a service aimed at companies and professionals and is not directed at children and adolescents. If we identify minors' data processed without an adequate basis, we will take the appropriate measures.",
        ],
      },
      { h2: "11. Changes to this policy" },
      {
        p: [
          "We may update this policy to reflect changes in the service, in providers or in the law. Material changes will be communicated by email or by a notice in the service, with the new update date shown at the top of this page. Continued use of Expirion after the new version takes effect means acknowledgment of the changes, without prejudice to the rights the law guarantees you.",
        ],
      },
      { h2: "12. Contact" },
      {
        p: [
          "Questions or requests about privacy: ",
          { emailSubject: "Privacy at Expirion" },
          ". See also ",
          { id: "dataDeletion", text: "how to request data deletion" },
          " and the ",
          { id: "terms", text: "Terms of Use" },
          ".",
        ],
      },
    ],
  },
  dataDeletion: {
    metaTitle: "Data deletion",
    metaDescription:
      "How to request deletion of your Expirion account or organization, what is deleted, what is kept and within what timeframes we respond.",
    heading: "Expirion data deletion",
    updatedLabel: "Last updated:",
    updatedDate: "December 20, 2026.",
    blocks: [
      {
        p: [
          "You may request deletion of your ",
          { strong: "personal account" },
          ", your ",
          { strong: "organization" },
          ", or only the data associated with an ",
          { strong: "external provider login" },
          " (Google, Microsoft or Facebook). Cancelling the subscription, by itself, does not delete data: without an active subscription, the workspace stays read-only and the records remain saved until deletion is requested. This page explains the difference between the requests, how to make them and what happens afterwards.",
        ],
      },
      { h2: "Personal account × organization" },
      {
        ul: [
          [
            { strong: "Deleting your personal account" },
            " deletes your access to Expirion and the data linked to your account (see below). If you belong to organizations of other people or companies, deleting your account ends your access to them, but ",
            { strong: "does not delete those organizations' records" },
            ", as they remain responsible for their own workspace.",
          ],
          [
            { strong: "Deleting the organization" },
            " deletes the entire workspace: documents, contracts, products, batches, files, invitations and other records of that organization, ending access for all members. This request can only be made by the organization's ",
            { strong: "owner" },
            " or by a representative with authority to do so. If you are a member and want to delete your company's records, talk to its owner or administrator.",
          ],
          [
            "If you are the ",
            { strong: "sole owner" },
            " of an organization and want to delete only your account, first transfer ownership to another member or also request deletion of the organization — otherwise, it would be left with no one responsible for the subscription and the data.",
          ],
          [
            { strong: "Unlinking an external login" },
            " (Google, Microsoft or Facebook) removes only that means of access and the data received from the provider for the link, keeping the account and other access methods. Revoking the authorization in the provider's settings stops the future link, but does not delete data already received by Expirion; to delete it, use the procedure below.",
          ],
        ],
      },
      { h2: "How to request" },
      {
        ol: [
          [
            "Write to ",
            { emailSubject: "Expirion data deletion" },
            " with the subject ",
            { strong: "Expirion data deletion" },
            ", preferably from your account email address.",
          ],
          [
            "Provide the email used in Expirion and what you want to delete: the personal account, an organization (provide its name) or only the link with a login provider. Never send your password, access codes, recovery codes or the two-step verification secret.",
          ],
          [
            "Before deleting an organization, export or copy the records you need (CSV reports are available on the corresponding screens) and, if there is an active subscription, cancel it in the billing portal from the dashboard — deleting the data does not replace cancelling the billing, and we may ask for that to be done before completing the organization's deletion.",
          ],
          [
            "We will reply through the same channel and may confirm your identity and, in the case of an organization, your authority to represent it, before processing the request. This protects your account against requests made by third parties.",
          ],
        ],
      },
      { h2: "Response timeframes" },
      {
        ul: [
          [
            "We confirm receipt of the request within ",
            { strong: "5 business days" },
            ".",
          ],
          [
            "We complete the deletion, or respond with reasons if something must be kept or the request cannot be fulfilled, within ",
            { strong: "15 calendar days" },
            " from confirmation of identity and the necessary information. Complex requests or those depending on third parties may require a longer period; in that case, we will explain the reason and the new estimate within the initial period.",
          ],
        ],
      },
      { h2: "What is deleted" },
      {
        ul: [
          [
            { strong: "Personal account:" },
            " profile name and email, password (protected representation), two-step verification secret and recovery codes, registered passkeys, active sessions, links with login providers and your memberships in organizations. Audit records pointing to your account are deleted or anonymized, as applicable.",
          ],
          [
            { strong: "Organization:" },
            " the workspace data — documents, categories, entities, contracts, requests, products, batches, actions and uploaded files, assisted label readings, team invitations, alert settings, history of notices sent and the organization's audit records — in addition to ending all members' access to that workspace. Members' personal accounts are not deleted by this request.",
          ],
          [
            { strong: "Login provider link:" },
            " the identifier and data received from that provider to identify or link your account.",
          ],
        ],
      },
      { p: ["Deletion is permanent and cannot be undone once completed."] },
      { h2: "What may be kept, and why" },
      {
        ul: [
          [
            { strong: "Billing, tax and accounting records" },
            " (for example, invoices and subscription history), for the periods required by applicable law. Stripe, as payment processor, keeps its records in accordance with its policy and legal obligations; payment method details never passed through Expirion.",
          ],
          [
            { strong: "Security records" },
            " needed to investigate incidents, prevent fraud and abuse and exercise rights in administrative or judicial proceedings, for as long as necessary for those purposes.",
          ],
          [
            { strong: "Backups" },
            ", until overwritten in the normal retention cycle. [TO COMPLETE: backup cycle period.] During that period, backup data is not used for any other purpose.",
          ],
          [
            { strong: "Data of other organizations and other members" },
            ", which are not affected by your request, and anonymized data that does not allow identifying you.",
          ],
        ],
      },
      {
        p: [
          "If any record must be kept, our response to the request will state what was kept and why, in accordance with the LGPD. For other data subject rights (access, correction, portability, etc.), see the ",
          { id: "privacy", text: "Privacy Policy" },
          ".",
        ],
      },
      {
        p: [
          { id: "privacy", text: "View the Privacy Policy" },
          " · ",
          { id: "terms", text: "View the Terms of Use" },
        ],
      },
    ],
  },
};

const es: LegalCopy = {
  terms: {
    metaTitle: "Términos de Uso",
    metaDescription:
      "Condiciones de uso de Expirion: servicio, cuenta, planes, prueba, cobro, cancelación, responsabilidades y límites.",
    heading: "Términos de Uso de Expirion",
    updatedLabel: "Última actualización:",
    updatedDate: "20 de diciembre de 2026.",
    blocks: [
      {
        p: [
          "Estos Términos de Uso regulan el acceso y el uso de Expirion, servicio de seguimiento de vencimientos operado por ISL Desenvolvimento e Tecnologia (ISL Digital), CNPJ [COMPLETAR: CNPJ (registro de empresa en Brasil)], con sede en [COMPLETAR: dirección completa de la sede], contacto ",
          { emailSubject: "Términos de Uso de Expirion" },
          ". Al crear una cuenta, aceptar una invitación de equipo o usar el servicio, aceptas estos Términos y la ",
          { id: "privacy", text: "Política de Privacidad" },
          ". Si usas Expirion en nombre de una empresa u organización, declaras tener facultades para representarla y vincularla a estos Términos; en ese caso, el «cliente» es esa organización.",
        ],
      },
      { h2: "1. El servicio" },
      {
        p: [
          "Expirion es una plataforma multiempresa (SaaS) para registrar y seguir los vencimientos de documentos, contratos, productos y lotes, organizar responsables y equipos y recibir alertas por correo electrónico según la configuración de cada organización. Las funciones pueden variar según el plan contratado y evolucionar con el tiempo.",
        ],
      },
      {
        p: [
          "Expirion es una herramienta de organización y recordatorio. ",
          { strong: "No es" },
          " asesoramiento jurídico, contable, regulatorio, sanitario ni de ninguna otra naturaleza, no sustituye los sistemas y controles oficiales de tu organización y no decide por ti qué renovar, descartar, dispensar o utilizar.",
        ],
      },
      { h2: "2. Cuenta, acceso y equipo" },
      {
        ul: [
          [
            "La cuenta es personal e intransferible. Eres responsable de mantener el acceso a tu correo electrónico y a tus medios de autenticación (enlace o código por correo, contraseña, verificación en dos pasos, passkey o inicio de sesión con un proveedor externo, según estén disponibles) y de toda actividad realizada con tu cuenta. Avísanos de inmediato si sospechas un acceso no autorizado.",
          ],
          [
            "Dentro de cada organización, los miembros tienen roles con permisos distintos: propietario (owner), administrador, editor y visualizador. Solo el propietario gestiona la suscripción y el cobro, transfiere la propiedad y elimina la organización. Las invitaciones de equipo se envían al correo indicado, valen por 7 días, solo puede aceptarlas quien controla ese correo y cuentan en el límite de miembros del plan mientras estén pendientes.",
          ],
          [
            "El cliente es responsable de gestionar quién tiene acceso a su entorno, asignar los roles adecuados y retirar rápidamente a quien deje de necesitar acceso.",
          ],
          [
            "Debes proporcionar información veraz y mantenerla actualizada, incluido un correo electrónico válido para el acceso, las alertas y las comunicaciones sobre la cuenta y el cobro.",
          ],
        ],
      },
      { h2: "3. Datos del cliente" },
      {
        p: [
          "Los datos y archivos que el cliente introduce en Expirion siguen siendo del cliente. Nos concedes una licencia limitada, no exclusiva y gratuita para alojar, procesar, mostrar y transmitir esos datos solo en la medida necesaria para operar, proteger y dar soporte al servicio — por ejemplo, almacenar los registros, generar alertas, enviar correos a los responsables y, cuando se solicite, enviar una imagen de etiqueta para lectura asistida.",
        ],
      },
      {
        p: [
          "El cliente es responsable de la exactitud y la licitud de los datos introducidos, de tener los derechos y las bases legales necesarios para incluirlos (incluidos datos personales de terceros) y de verificar fechas e información antes de actuar basándose en ellos. Recomendamos conservar copias propias de los registros importantes; los informes pueden exportarse en CSV en las pantallas donde esa función está disponible.",
        ],
      },
      { h2: "4. Planes, límites y período de prueba" },
      {
        ul: [
          [
            { strong: "Starter:" },
            " R$ 49,90/mes (US$ 12/mes o € 12/mes) — hasta 100 documentos y 3 miembros.",
          ],
          [
            { strong: "Pro:" },
            " R$ 149,90/mes (US$ 39/mes o € 39/mes) — hasta 500 documentos y 10 miembros.",
          ],
          [
            { strong: "Business:" },
            " R$ 399,90/mes (US$ 99/mes o € 99/mes) — hasta 2.500 documentos y 30 miembros.",
          ],
        ],
      },
      {
        p: [
          "La moneda de la suscripción es la elegida para la organización entre real brasileño (BRL), dólar estadounidense (USD) y euro (EUR), según la disponibilidad en el checkout. Las condiciones comerciales diferentes (por ejemplo, un plan Enterprise) solo valen si se acuerdan por escrito.",
        ],
      },
      {
        p: [
          "Las organizaciones nuevas comienzan con ",
          { strong: "14 días de prueba gratuita, sin necesidad de tarjeta" },
          ", con los límites del plan Pro durante la prueba. Crear la cuenta y usar la prueba no genera ningún cobro. Al final de la prueba, si no se contrata ninguna suscripción, el entorno pasa a ",
          { strong: "solo lectura" },
          ": los datos siguen guardados y pueden consultarse, pero no es posible crear ni editar registros hasta que se active la suscripción. No borramos tus datos por el simple fin de la prueba.",
        ],
      },
      {
        p: [
          "Si el uso alcanza los límites del plan (documentos o miembros, incluidas las invitaciones pendientes), puede ser necesario archivar registros, retirar miembros o pasar a un plan mayor para seguir incluyendo elementos.",
        ],
      },
      { h2: "5. Suscripción, cobro e impuestos" },
      {
        ul: [
          [
            "La suscripción es mensual y se renueva automáticamente en cada ciclo, hasta que se cancele, por el precio del plan y la moneda contratados. El cobro lo procesa Stripe, en sus páginas (Checkout y portal de cobro); los datos del medio de pago se introducen directamente en Stripe y nunca pasan por Expirion.",
          ],
          [
            "Si te suscribes durante la prueba gratuita, el primer cobro se produce al final del período de prueba restante, según se muestra en el checkout.",
          ],
          [
            "Los precios mostrados pueden no incluir tributos que, conforme a la legislación aplicable al cliente y al lugar de contratación, deban añadirse o ser recaudados por el propio cliente. [COMPLETAR: definir, tras revisión contable, el tratamiento de tributos y la emisión de factura para clientes en Brasil y en el exterior.]",
          ],
          [
            "Podemos modificar precios y límites de los planes para ciclos futuros, con aviso previo por correo electrónico o en el servicio. El cambio no afecta el ciclo ya pagado; si no estás de acuerdo, puedes cancelar antes de la siguiente renovación.",
          ],
        ],
      },
      { h2: "6. Cancelación, reembolso y fallo de pago" },
      {
        ul: [
          [
            { strong: "Cancelación:" },
            " el propietario puede cancelar en cualquier momento en el portal de cobro accesible desde el panel («Gestionar suscripción y facturas»). La cancelación vale a partir del siguiente ciclo: el acceso completo continúa hasta el fin del período ya pagado y, después de eso, el entorno pasa a solo lectura, sin borrar los datos. Cancelar la suscripción no elimina la cuenta ni la organización; para eso, consulta ",
            { id: "dataDeletion", text: "Eliminación de datos" },
            ".",
          ],
          [
            { strong: "Reembolso:" },
            " como regla, los importes de ciclos ya iniciados no son reembolsables y no hay reembolso proporcional por cancelar a mitad de ciclo. Esto no afecta los derechos garantizados por la legislación aplicable — incluido, cuando corresponda, el derecho de desistimiento del consumidor — ni la corrección de un cobro indebido o duplicado, que se devolverá por el mismo medio de pago.",
          ],
          [
            { strong: "Fallo de pago:" },
            " si un cobro falla, el entorno permanece en uso normal durante una ",
            { strong: "gracia de 7 días" },
            ", con aviso en el panel. Si la deuda persiste tras la gracia, el entorno pasa a solo lectura (sin borrar datos) hasta su regularización en el portal de cobro.",
          ],
        ],
      },
      { h2: "7. Alertas y lectura asistida: ayuda, no garantía" },
      {
        p: [
          "Las alertas de vencimiento son una ayuda para organizar tu rutina, ",
          { strong: "no una garantía" },
          " de que no se perderá ningún plazo. El envío depende de factores como: fechas y responsables registrados correctamente, alertas habilitadas en la configuración, correo electrónico válido y bandeja de entrada accesible (la alerta puede caer en spam o ser rechazada por el proveedor del destinatario), disponibilidad de nuestra infraestructura y de los proveedores de correo y demás servicios de terceros.",
        ],
      },
      {
        p: [
          "Corresponde exclusivamente al cliente seguir sus plazos, verificar las fechas en las fuentes oficiales (documentos, organismos emisores, etiquetas y contratos) y gestionar renovaciones, sustituciones o descartes a tiempo. Del mismo modo, la lectura asistida de etiquetas solo sugiere los campos identificados en la imagen, con una estimación de legibilidad: verifica siempre con la etiqueta original antes de guardar o usar cualquier dato.",
        ],
      },
      { h2: "8. Uso aceptable" },
      { p: ["Aceptas no:"] },
      {
        ul: [
          ["usar Expirion con fines ilícitos ni introducir datos que no tienes derecho a tratar;"],
          [
            "intentar acceder a cuentas, organizaciones o datos de terceros, ni eludir controles de acceso, límites del plan o medidas de seguridad;",
          ],
          [
            "sobrecargar, interferir o intentar comprometer la infraestructura del servicio, incluso mediante automatización abusiva;",
          ],
          [
            "revender, sublicenciar o poner el servicio a disposición de terceros fuera de tu organización, sin acuerdo escrito;",
          ],
          [
            "copiar, descompilar o aplicar ingeniería inversa al servicio, excepto en los límites permitidos por la ley; ni",
          ],
          ["usar el servicio para enviar spam o comunicaciones no solicitadas a terceros."],
        ],
      },
      { h2: "9. Disponibilidad y soporte" },
      {
        p: [
          "Trabajamos para mantener Expirion disponible y seguro, pero el servicio se ofrece «tal cual» y puede sufrir interrupciones por mantenimiento, fallos de proveedores (alojamiento, base de datos, correo electrónico, pagos y proveedores de inicio de sesión) o eventos fuera de nuestro control razonable. No garantizamos disponibilidad ininterrumpida ni un nivel de servicio (SLA) específico, salvo acuerdo escrito. Podemos modificar, suspender o discontinuar funciones, con aviso previo razonable cuando el cambio sea relevante para el uso contratado.",
        ],
      },
      {
        p: [
          "El soporte se presta por correo electrónico en ",
          { emailSubject: "Soporte de Expirion" },
          ". [COMPLETAR: horario de atención y plazo objetivo de primera respuesta, si se asumen.]",
        ],
      },
      { h2: "10. Propiedad intelectual" },
      {
        p: [
          "Expirion, su marca, interfaz, código y demás elementos del servicio pertenecen a ISL Digital o a sus licenciantes. Estos Términos conceden solo el derecho de uso del servicio durante la vigencia de la cuenta/suscripción, sin transferencia de propiedad intelectual. Las sugerencias y comentarios que nos envíes pueden usarse libremente para mejorar el servicio, sin obligación de compensación.",
        ],
      },
      { h2: "11. Privacidad y protección de datos" },
      {
        p: [
          "El tratamiento de datos personales se describe en la ",
          { id: "privacy", text: "Política de Privacidad" },
          ", que enumera los proveedores (subencargados) utilizados. En relación con los datos introducidos por la organización, ella actúa como responsable (controladora) e ISL Digital como encargada (operadora), tratando esos datos solo para prestar el servicio y siguiendo las instrucciones del cliente manifestadas mediante el uso de la plataforma. Cada parte es responsable de cumplir la LGPD (Ley General de Protección de Datos de Brasil) en las actividades bajo su control, incluido atender los derechos de los titulares y comunicar incidentes cuando la ley lo exija.",
        ],
      },
      { h2: "12. Suspensión y terminación" },
      {
        ul: [
          [
            "Podemos suspender o terminar el acceso, total o parcialmente, en caso de incumplimiento de estos Términos, uso que ponga en riesgo el servicio o a terceros, exigencia legal o impago persistente tras la gracia prevista en la sección 6. Cuando sea viable y no haya riesgo ni exigencia legal en contrario, avisaremos antes y daremos oportunidad de corrección.",
          ],
          [
            "Puedes dejar de usar el servicio en cualquier momento, cancelar la suscripción conforme a la sección 6 y solicitar la eliminación de la cuenta o de la organización conforme a la página de ",
            { id: "dataDeletion", text: "Eliminación de datos" },
            ". Antes de eliminar, exporta o copia los registros que necesites: la eliminación es definitiva, salvo los registros que debamos conservar por obligación legal o para la defensa de derechos.",
          ],
          [
            "La terminación no afecta los importes ya debidos ni las cláusulas que, por su naturaleza, deben sobrevivir, como la propiedad de los datos y la intelectual, las responsabilidades y la ley aplicable.",
          ],
        ],
      },
      { h2: "13. Responsabilidades y límites" },
      {
        p: [
          "En la máxima medida permitida por la legislación aplicable, ISL Digital no responde por daños indirectos, lucro cesante, pérdida de oportunidad ni perjuicios derivados de plazos perdidos, datos introducidos incorrectamente por el cliente, alertas no recibidas o no leídas, decisiones tomadas basándose en los registros del servicio o indisponibilidad de servicios de terceros. Nuestra responsabilidad total, relacionada con el servicio, se limita al total pagado por el cliente en los 12 meses anteriores al hecho que dé origen a la reclamación.",
        ],
      },
      {
        p: [
          "Nada en estos Términos excluye ni limita responsabilidades que no puedan excluirse o limitarse por ley, incluidas las derivadas de dolo, los derechos irrenunciables del consumidor y las obligaciones de protección de datos personales. [COMPLETAR: validar los límites y la redacción de esta sección en revisión jurídica.]",
        ],
      },
      { h2: "14. Cambios en estos Términos" },
      {
        p: [
          "Podemos actualizar estos Términos para reflejar cambios en el servicio o en la legislación. Los cambios relevantes se comunicarán por correo electrónico o aviso en el servicio con antelación razonable y entrarán en vigor en la fecha indicada en la comunicación; el uso continuado después de esa fecha significa aceptación. Si no estás de acuerdo, puedes cancelar la suscripción y dejar de usar el servicio antes de la vigencia de la nueva versión.",
        ],
      },
      { h2: "15. Ley aplicable y foro" },
      {
        p: [
          "Estos Términos se rigen por la legislación brasileña. Se elige el foro de la comarca (distrito judicial) de [COMPLETAR: comarca (distrito judicial) de la sede] para dirimir controversias, salvo el foro que la legislación aplicable garantice al consumidor u otra parte protegida. Las comunicaciones formales pueden enviarse a ",
          { emailSubject: "Términos de Uso de Expirion" },
          ".",
        ],
      },
      {
        p: [
          "Consulta también la ",
          { id: "privacy", text: "Política de Privacidad" },
          " y la página de ",
          { id: "dataDeletion", text: "Eliminación de datos" },
          ".",
        ],
      },
    ],
  },
  privacy: {
    metaTitle: "Política de Privacidad",
    metaDescription:
      "Cómo trata Expirion los datos personales, qué proveedores utiliza y cuáles son los derechos del titular.",
    heading: "Política de Privacidad",
    updatedLabel: "Última actualización:",
    updatedDate: "20 de diciembre de 2026.",
    blocks: [
      {
        p: [
          "Expirion es operado por ISL Desenvolvimento e Tecnologia (ISL Digital), CNPJ [COMPLETAR: CNPJ (registro de empresa en Brasil)], con sede en [COMPLETAR: dirección completa de la sede]. Esta política explica, conforme a la Ley General de Protección de Datos Personales de Brasil (Ley n.º 13.709/2018 — LGPD), qué datos personales tratamos en el sitio y en el servicio, para qué, con quién se comparten y cuáles son tus derechos. Debe leerse junto con los ",
          { id: "terms", text: "Términos de Uso" },
          ".",
        ],
      },
      { h2: "1. Quién es responsable del tratamiento" },
      {
        p: [
          "ISL Digital es la ",
          { strong: "responsable (controladora)" },
          " de los datos de cuenta, acceso, cobro, soporte y seguridad de Expirion. En cambio, los registros que una organización cliente introduce en su entorno — por ejemplo, documentos, responsables, contrapartes, productos y lotes — los trata ISL Digital como ",
          { strong: "encargada (operadora)" },
          ", siguiendo las instrucciones de esa organización, que es la responsable de esos datos y decide qué incluir, quién puede acceder a ellos y durante cuánto tiempo conservarlos.",
        ],
      },
      {
        p: [
          "Encargado del tratamiento de datos personales (DPO): [COMPLETAR: nombre del encargado] — canal de contacto: [COMPLETAR: correo electrónico del encargado]. Mientras ese canal no se publique, las solicitudes sobre privacidad pueden enviarse a ",
          { emailSubject: "Privacidad en Expirion" },
          ".",
        ],
      },
      { h2: "2. Datos que tratamos y para qué" },
      {
        ul: [
          [
            { strong: "Cuenta y acceso." },
            " Nombre (cuando se informa), correo electrónico, identificador de la cuenta, fecha de verificación del correo y registros de acceso. Usamos estos datos para crear y mantener tu cuenta, autenticarte, enviar enlaces y códigos de acceso y proteger el servicio. Si defines una contraseña, guardamos solo una representación protegida de ella, nunca la contraseña en texto legible. Si activas la verificación en dos pasos (MFA), el secreto del autenticador se guarda cifrado y los códigos de recuperación solo como resúmenes (hashes). Si registras una passkey, guardamos la clave pública correspondiente — la clave privada y tu biometría nunca salen de tu dispositivo.",
          ],
          [
            { strong: "Inicio de sesión con proveedor externo." },
            " Cuando eliges entrar o vincular un proveedor disponible (Google, Microsoft o Facebook, según estén habilitados en el servicio), recibimos los datos autorizados en ese flujo, como el identificador de tu cuenta en el proveedor, el nombre y, cuando el proveedor lo comparte de forma verificada, el correo electrónico. Usamos estos datos solo para identificar o vincular tu cuenta en Expirion. No recibimos tu contraseña del proveedor.",
          ],
          [
            { strong: "Organización y equipo." },
            " Nombre de la organización, país, zona horaria, moneda e idioma, miembros y sus roles (propietario, administrador, editor y visualizador), invitaciones enviadas (correo invitado, rol y validez de 7 días; guardamos solo el resumen del token de la invitación) y registros de auditoría de las acciones realizadas en el entorno.",
          ],
          [
            { strong: "Registros introducidos por la organización." },
            " Documentos y sus datos (título, emisor, número, fechas de emisión y vencimiento, responsable), entidades y contrapartes, contratos, solicitudes de documentos, productos y lotes monitoreados, archivos e imágenes enviados (por ejemplo, fotos de etiquetas) y lecturas asistidas de esos archivos. Estos registros pueden contener datos personales de terceros indicados por la organización; corresponde a ella tener base legal para incluirlos e informar a esas personas, cuando corresponda.",
          ],
          [
            { strong: "Alertas y mensajes transaccionales." },
            " Correos de acceso (enlace o código), invitaciones de equipo y alertas de vencimiento de documentos y lotes, según la configuración de la organización y los responsables definidos en ella. Son mensajes necesarios para el funcionamiento del servicio, no publicidad. Registramos el envío (o el fallo) de las alertas para evitar duplicidades e investigar problemas.",
          ],
          [
            { strong: "Cobro." },
            " Plan contratado, moneda, estado y período de la suscripción, identificadores de cliente y de suscripción en el proveedor de pagos y eventos de factura (pago confirmado o fallido). ",
            {
              strong:
                "Los datos de tu tarjeta nunca pasan por Expirion ni los almacenamos nosotros",
            },
            ": se introducen directamente en las páginas de Stripe (Checkout y portal de cobro), que trata esos datos conforme a su política.",
          ],
          [
            { strong: "Sesión, seguridad y registros técnicos." },
            " Cookies estrictamente necesarias (consulta la sección 6), registros técnicos de funcionamiento y de fallos y controles de límite de envío de correos de acceso, usados para mantener tu sesión, prevenir abuso y fraude e investigar incidentes.",
          ],
        ],
      },
      {
        p: [
          "No vendemos datos personales ni los usamos para publicidad dirigida. No solicitamos datos personales sensibles para el uso de Expirion; si la organización introduce ese tipo de dato en sus registros, es responsable de tener una base legal adecuada para ello.",
        ],
      },
      { h2: "3. Bases legales (LGPD)" },
      {
        ul: [
          [
            { strong: "Ejecución de contrato y procedimientos preliminares" },
            " (art. 7, V): crear la cuenta, prestar el servicio, enviar alertas e invitaciones, procesar la suscripción y dar soporte.",
          ],
          [
            { strong: "Cumplimiento de obligación legal o regulatoria" },
            " (art. 7, II): conservar registros fiscales, contables y demás registros exigidos por la ley.",
          ],
          [
            { strong: "Interés legítimo" },
            " (art. 7, IX): seguridad de la cuenta y de la plataforma, prevención de fraude y abuso, registros de auditoría y mejora de la confiabilidad del servicio, siempre con evaluación del impacto sobre tus derechos.",
          ],
          [
            { strong: "Consentimiento" },
            " (art. 7, I), cuando corresponda — por ejemplo, al autorizar el inicio de sesión con un proveedor externo o al solicitar la lectura asistida de una etiqueta. Puedes revocar el vínculo con el proveedor en cualquier momento; la revocación no afecta los tratamientos ya realizados.",
          ],
        ],
      },
      {
        p: [
          "Para los datos introducidos por la organización cliente, las bases legales las define ella, en su condición de responsable; ISL Digital trata esos datos solo para prestar el servicio contratado.",
        ],
      },
      { h2: "4. Proveedores (subencargados) y compartición" },
      {
        p: [
          "Compartimos datos solo con los proveedores necesarios para la operación de Expirion, cada uno tratando los datos para la finalidad indicada y conforme a sus términos y su política de privacidad:",
        ],
      },
      {
        ul: [
          [
            { strong: "Vercel" },
            " — alojamiento de la aplicación y registros técnicos de funcionamiento.",
          ],
          [
            { strong: "Neon" },
            " — base de datos, donde quedan cuentas, organizaciones, registros y archivos enviados.",
          ],
          [
            { strong: "Resend" },
            " — envío de los correos transaccionales: enlaces y códigos de acceso, invitaciones de equipo y alertas de vencimiento.",
          ],
          [
            { strong: "Stripe" },
            " — checkout, portal de cobro, procesamiento de pagos, facturas y gestión de la suscripción. Es Stripe quien recibe y guarda los datos del medio de pago.",
          ],
          [
            { strong: "Google, Microsoft y Facebook" },
            " — solo cuando usas el inicio de sesión con el proveedor correspondiente, en los términos de la sección 2.",
          ],
          [
            { strong: "OpenAI" },
            " — solo cuando un miembro de la organización solicita la lectura asistida de una imagen de etiqueta y esa función está habilitada: la imagen se envía a OpenAI para extraer los campos visibles (producto, fabricante, lote, fechas y código de barras), con instrucción de no almacenamiento de la solicitud. El resultado es una sugerencia que debe verificarse antes de guardarse en el registro.",
          ],
        ],
      },
      {
        p: [
          "Si la organización configura un destino propio para recibir avisos de vencimiento (webhook), los datos de la alerta se envían a la dirección indicada por ella, bajo su responsabilidad. También podemos compartir datos cuando lo exija la ley, una orden judicial o una autoridad competente, y en una eventual reorganización societaria, siempre con aviso cuando la ley lo exija.",
        ],
      },
      { h2: "5. Transferencia internacional" },
      {
        p: [
          "Algunos de los proveedores anteriores operan infraestructura fuera de Brasil, por lo que el tratamiento puede implicar transferencia internacional de datos personales. En esos casos, buscamos proveedores que asuman compromisos de protección compatibles con la LGPD y adoptamos las garantías previstas en el art. 33 de la LGPD, como las necesarias para la ejecución del contrato contigo. [COMPLETAR: confirmar, tras revisión jurídica, el mecanismo de transferencia aplicable a cada proveedor.]",
        ],
      },
      { h2: "6. Cookies" },
      {
        p: [
          "Usamos solo cookies estrictamente necesarias: la cookie de sesión que te mantiene autenticado (sesiones de hasta 7 días), cookies temporales de seguridad de los flujos de inicio de sesión con proveedor, código por correo, passkey y vínculo de cuenta. ",
          {
            strong:
              "No usamos cookies de analítica, publicidad ni rastreo entre sitios",
          },
          " en la versión actual de Expirion. Como estas cookies son indispensables para el acceso, bloquearlas en el navegador puede impedir el inicio de sesión.",
        ],
      },
      { h2: "7. Conservación" },
      {
        ul: [
          [
            { strong: "Cuenta y organización:" },
            " mientras la cuenta o la organización esté activa. Terminar o cancelar la suscripción no borra los datos: sin suscripción vigente, el entorno puede quedar en modo de solo lectura, con los datos preservados, hasta que se solicite la eliminación (consulta ",
            { id: "dataDeletion", text: "Eliminación de datos" },
            ").",
          ],
          [
            { strong: "Elementos temporales:" },
            " los enlaces de acceso vencen en 15 minutos y son de un solo uso; los códigos de acceso, desafíos de passkey e invitaciones de equipo vencen en los plazos indicados en cada flujo (invitaciones, en 7 días) y se descartan o invalidan tras su uso o vencimiento.",
          ],
          [
            { strong: "Registros conservados por obligación o defensa de derechos:" },
            " los datos de cobro y los registros fiscales y contables se conservan por los plazos exigidos por la legislación aplicable; los registros de seguridad y auditoría, por el tiempo necesario para investigar incidentes y ejercer regularmente derechos.",
          ],
          [
            { strong: "Copias de seguridad (backups):" },
            " los datos eliminados pueden permanecer en copias de seguridad hasta ser sobrescritos en el ciclo normal de conservación de las copias. [COMPLETAR: plazo del ciclo de copias de seguridad.]",
          ],
        ],
      },
      { h2: "8. Tus derechos como titular" },
      {
        p: [
          "En los términos del art. 18 de la LGPD, puedes solicitar, en cualquier momento:",
        ],
      },
      {
        ul: [
          ["confirmación de la existencia de tratamiento y acceso a tus datos;"],
          ["corrección de datos incompletos, inexactos o desactualizados;"],
          [
            "anonimización, bloqueo o eliminación de datos innecesarios, excesivos o tratados en disconformidad con la LGPD;",
          ],
          [
            "portabilidad de los datos, observados los secretos comercial e industrial y la reglamentación de la ANPD (Autoridad Nacional de Protección de Datos de Brasil);",
          ],
          [
            "eliminación de los datos tratados con tu consentimiento, salvo las hipótesis de conservación previstas en la ley;",
          ],
          ["información sobre las entidades con las que compartimos tus datos;"],
          [
            "información sobre la posibilidad de no dar el consentimiento y las consecuencias de ello;",
          ],
          ["revocación del consentimiento, cuando esa sea la base del tratamiento;"],
          [
            "oposición a un tratamiento realizado con base en otra hipótesis legal, en caso de incumplimiento de la LGPD; y",
          ],
          [
            "revisión de decisiones tomadas únicamente con base en tratamiento automatizado que afecten tus intereses. Expirion no toma decisiones de ese tipo sobre ti: la lectura asistida de etiquetas solo sugiere campos para verificación humana.",
          ],
        ],
      },
      {
        p: [
          "Para ejercer estos derechos, escribe a ",
          { emailSubject: "Privacidad en Expirion" },
          ". Podemos confirmar tu identidad antes de atender la solicitud, para proteger tu cuenta. Para datos introducidos por tu organización, la solicitud puede necesitar ser tratada por el responsable de esa organización, en su condición de responsable; en ese caso, te orientaremos y apoyaremos a la organización en la atención. También puedes peticionar ante la ANPD (Autoridad Nacional de Protección de Datos de Brasil).",
        ],
      },
      { h2: "9. Seguridad" },
      {
        p: [
          "Adoptamos medidas técnicas y administrativas para proteger los datos, como control de acceso por roles dentro de cada organización, aislamiento entre organizaciones, contraseñas guardadas solo como representación protegida, secreto de MFA cifrado, tokens de invitación guardados como resumen y limitación de intentos de acceso. Ningún sistema es totalmente inmune a incidentes; si ocurre un incidente de seguridad con riesgo o daño relevante, comunicaremos a los afectados y a la ANPD conforme a la LGPD.",
        ],
      },
      { h2: "10. Público del servicio" },
      {
        p: [
          "Expirion es un servicio dirigido a empresas y profesionales y no está dirigido a niños y adolescentes. Si identificamos datos de menores tratados sin la base adecuada, adoptaremos las medidas correspondientes.",
        ],
      },
      { h2: "11. Cambios en esta política" },
      {
        p: [
          "Podemos actualizar esta política para reflejar cambios en el servicio, en los proveedores o en la legislación. Los cambios relevantes se comunicarán por correo electrónico o aviso en el servicio, con la nueva fecha de actualización indicada en la parte superior de esta página. El uso continuado de Expirion tras la vigencia de la nueva versión significa conocimiento de los cambios, sin perjuicio de los derechos que la ley te garantiza.",
        ],
      },
      { h2: "12. Contacto" },
      {
        p: [
          "Dudas o solicitudes sobre privacidad: ",
          { emailSubject: "Privacidad en Expirion" },
          ". Consulta también ",
          { id: "dataDeletion", text: "cómo solicitar la eliminación de datos" },
          " y los ",
          { id: "terms", text: "Términos de Uso" },
          ".",
        ],
      },
    ],
  },
  dataDeletion: {
    metaTitle: "Eliminación de datos",
    metaDescription:
      "Cómo solicitar la eliminación de tu cuenta o de tu organización en Expirion, qué se borra, qué se conserva y en qué plazos respondemos.",
    heading: "Eliminación de datos de Expirion",
    updatedLabel: "Última actualización:",
    updatedDate: "20 de diciembre de 2026.",
    blocks: [
      {
        p: [
          "Puedes solicitar la eliminación de tu ",
          { strong: "cuenta personal" },
          ", de tu ",
          { strong: "organización" },
          " o solo de los datos asociados a un ",
          { strong: "inicio de sesión con proveedor externo" },
          " (Google, Microsoft o Facebook). Cancelar la suscripción, por sí solo, no elimina datos: sin suscripción vigente, el entorno queda en solo lectura y los registros siguen guardados hasta que se solicite la eliminación. Esta página explica la diferencia entre las solicitudes, cómo hacerlas y qué sucede después.",
        ],
      },
      { h2: "Cuenta personal × organización" },
      {
        ul: [
          [
            { strong: "Eliminar la cuenta personal" },
            " borra tu acceso a Expirion y los datos ligados a tu cuenta (consulta más abajo). Si participas en organizaciones de otras personas o empresas, eliminar tu cuenta termina tu acceso a ellas, pero ",
            { strong: "no borra los registros de esas organizaciones" },
            ", que siguen siendo responsables de su propio entorno.",
          ],
          [
            { strong: "Eliminar la organización" },
            " borra el entorno entero: documentos, contratos, productos, lotes, archivos, invitaciones y demás registros de esa organización, terminando el acceso de todos los miembros. Esta solicitud solo puede hacerla el ",
            { strong: "propietario" },
            " de la organización o un representante con facultades para ello. Si eres miembro y quieres borrar registros de tu empresa, habla con su propietario o administrador.",
          ],
          [
            "Si eres el ",
            { strong: "único propietario" },
            " de una organización y quieres eliminar solo tu cuenta, antes transfiere la propiedad a otro miembro o solicita también la eliminación de la organización — de lo contrario, quedaría sin responsable de la suscripción y de los datos.",
          ],
          [
            { strong: "Desvincular un inicio de sesión externo" },
            " (Google, Microsoft o Facebook) retira solo ese medio de acceso y los datos recibidos del proveedor para el vínculo, manteniendo la cuenta y los demás accesos. Revocar la autorización en la configuración del proveedor interrumpe el vínculo futuro, pero no borra los datos ya recibidos por Expirion; para borrarlos, usa el procedimiento siguiente.",
          ],
        ],
      },
      { h2: "Cómo solicitar" },
      {
        ol: [
          [
            "Escribe a ",
            { emailSubject: "Eliminación de datos de Expirion" },
            " con el asunto ",
            { strong: "Eliminación de datos de Expirion" },
            ", preferiblemente desde el correo electrónico de tu cuenta.",
          ],
          [
            "Informa el correo usado en Expirion y qué quieres eliminar: la cuenta personal, una organización (informa su nombre) o solo el vínculo con un proveedor de inicio de sesión. Nunca envíes tu contraseña, códigos de acceso, códigos de recuperación ni el secreto de la verificación en dos pasos.",
          ],
          [
            "Antes de eliminar una organización, exporta o copia los registros que necesites (los informes en CSV están disponibles en las pantallas correspondientes) y, si hay una suscripción activa, cancélala en el portal de cobro desde el panel — la eliminación de los datos no sustituye la cancelación del cobro, y podemos pedir que se haga antes de concluir la eliminación de la organización.",
          ],
          [
            "Responderemos por el mismo canal y podremos confirmar tu identidad y, en el caso de una organización, tus facultades de representación, antes de procesar la solicitud. Esto protege tu cuenta contra solicitudes hechas por terceros.",
          ],
        ],
      },
      { h2: "Plazos de respuesta" },
      {
        ul: [
          [
            "Confirmamos la recepción de la solicitud en hasta ",
            { strong: "5 días hábiles" },
            ".",
          ],
          [
            "Concluimos la eliminación, o respondemos de forma fundamentada si algo debe conservarse o si la solicitud no puede atenderse, en hasta ",
            { strong: "15 días corridos" },
            " desde la confirmación de la identidad y de la información necesaria. Las solicitudes complejas o que dependan de terceros pueden exigir un plazo mayor; en ese caso, avisaremos el motivo y la nueva previsión dentro del plazo inicial.",
          ],
        ],
      },
      { h2: "Qué se borra" },
      {
        ul: [
          [
            { strong: "Cuenta personal:" },
            " nombre y correo del perfil, contraseña (representación protegida), secreto y códigos de recuperación de la verificación en dos pasos, passkeys registradas, sesiones activas, vínculos con proveedores de inicio de sesión y tus participaciones (memberships) en las organizaciones. Los registros de auditoría que apuntan a tu cuenta se borran o anonimizan, según el caso.",
          ],
          [
            { strong: "Organización:" },
            " los datos del entorno — documentos, categorías, entidades, contratos, solicitudes, productos, lotes, acciones y archivos enviados, lecturas asistidas de etiquetas, invitaciones de equipo, configuración de alertas, historial de avisos enviados y registros de auditoría de la organización — además del fin del acceso de todos los miembros a ese entorno. Las cuentas personales de los miembros no se borran con esta solicitud.",
          ],
          [
            { strong: "Vínculo con proveedor de inicio de sesión:" },
            " el identificador y los datos recibidos de ese proveedor para identificar o vincular tu cuenta.",
          ],
        ],
      },
      { p: ["La eliminación es definitiva y no puede deshacerse una vez concluida."] },
      { h2: "Qué puede conservarse, y por qué" },
      {
        ul: [
          [
            { strong: "Registros de cobro, fiscales y contables" },
            " (por ejemplo, facturas e historial de la suscripción), por los plazos exigidos por la legislación aplicable. Stripe, como procesadora de pagos, conserva sus registros conforme a su política y sus obligaciones legales; los datos del medio de pago nunca pasaron por Expirion.",
          ],
          [
            { strong: "Registros de seguridad" },
            " necesarios para investigar incidentes, prevenir fraude y abuso y ejercer derechos en procesos administrativos o judiciales, por el tiempo necesario para esas finalidades.",
          ],
          [
            { strong: "Copias de seguridad (backups)" },
            ", hasta ser sobrescritas en el ciclo normal de conservación. [COMPLETAR: plazo del ciclo de copias de seguridad.] Durante ese período, los datos en copia de seguridad no se usan para ninguna otra finalidad.",
          ],
          [
            { strong: "Datos de otras organizaciones y de otros miembros" },
            ", que no se ven afectados por tu solicitud, y datos anonimizados que no permitan identificarte.",
          ],
        ],
      },
      {
        p: [
          "Si algún registro debe conservarse, nuestra respuesta a la solicitud informará qué se conservó y el motivo, conforme a la LGPD. Para otros derechos del titular (acceso, corrección, portabilidad, etc.), consulta la ",
          { id: "privacy", text: "Política de Privacidad" },
          ".",
        ],
      },
      {
        p: [
          { id: "privacy", text: "Consultar la Política de Privacidad" },
          " · ",
          { id: "terms", text: "Consultar los Términos de Uso" },
        ],
      },
    ],
  },
};

export const legalDictionaries: Record<Locale, LegalCopy> = {
  "pt-BR": ptBR as LegalCopy,
  en,
  es,
};

export function getLegalCopy(locale: Locale): LegalCopy {
  return legalDictionaries[locale];
}
