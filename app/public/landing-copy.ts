// Dicionário pt-BR das superfícies públicas (landing, preços, demo).
// É o idioma-fonte: en/es em i18n/landing.ts são tipados a partir dele,
// então chave faltante quebra a compilação. Nenhum texto vive em imagem
// nem solto no JSX. Placeholders usam {nome} via `formatCopy`.

export const landingLocale = "pt-BR";

export type HeroSegmentId = "all" | "health" | "accounting" | "construction" | "condos";

export interface HeroPanelItem {
  id: string;
  /** Segmentos em que a linha aparece nas abas do painel. */
  segments: Exclude<HeroSegmentId, "all">[];
  /** Mostra a linha na aba "Todos" (mistura de segmentos de propósito). */
  featured?: boolean;
  /** Dias até o vencimento; negativo = já venceu. Relativo, não envelhece. */
  dueInDays: number;
}

export const landingCopy = {
  meta: {
    title: "Expirion | Controle de vencimentos de documentos e lotes",
    description:
      "Alvarás, licenças, certidões, contratos e lotes de medicamentos em um só painel, com alertas por e-mail antes de cada vencimento. Teste grátis por 14 dias, sem cartão.",
  },
  hero: {
    badge: "Para empresas que não podem perder um prazo",
    title: "Nenhum vencimento importante passa despercebido",
    subtitle:
      "Alvarás, licenças, certidões, contratos e lotes de medicamentos em um só painel, com alertas antes de cada vencimento, para a sua equipe agir a tempo.",
    primaryCta: "Começar grátis",
    secondaryCta: "Ver demonstração",
    proof: [
      "14 dias de teste grátis, sem cartão de crédito",
      "Alertas automáticos por e-mail",
      "Equipe com papéis e permissões",
    ],
  },
  panel: {
    ariaLabel: "Exemplo do painel do Expirion com itens fictícios de vários segmentos",
    domain: "expirion.cloud",
    brandAlt: "",
    heading: "Visão geral dos vencimentos",
    monitoredItems: "{count} itens monitorados",
    newItem: "+ Novo item",
    tabsLabel: "Exemplos por segmento",
    tabs: {
      all: "Todos",
      health: "Saúde",
      accounting: "Contabilidade",
      construction: "Construção",
      condos: "Condomínios",
    } satisfies Record<HeroSegmentId, string>,
    dueIn: "vence {relative}",
    overdue: "venceu {relative}",
    dueToday: "vence hoje",
    fictionalNote: "Exemplo com dados fictícios",
    items: {
      "alvara-padaria": { name: "Alvará de funcionamento", owner: "Padaria Central" },
      "lote-clinica": { name: "Lote de medicamento", owner: "Clínica Vida" },
      "certidao-construtora": { name: "Certidão negativa", owner: "Construtora Alfa" },
      "licenca-hospital": { name: "Licença sanitária", owner: "Hospital Santa Clara" },
      "alvara-sanitario-clinica": { name: "Alvará sanitário", owner: "Clínica Vida" },
      "calibracao-hospital": { name: "Certificado de calibração de equipamento", owner: "Hospital Santa Clara" },
      "certidao-cliente-padaria": { name: "Certidão negativa de débitos", owner: "Cliente: Padaria Central" },
      "alvara-cliente-loja": { name: "Alvará de funcionamento", owner: "Cliente: Loja Horizonte" },
      "licenca-cliente-industria": { name: "Licença ambiental", owner: "Cliente: Indústria Vetor" },
      "licenca-obra": { name: "Licença de obra", owner: "Residencial Parque" },
      "seguro-obra": { name: "Seguro da obra", owner: "Construtora Alfa" },
      "contrato-empreitada": { name: "Contrato de empreitada", owner: "Construtora Alfa" },
      "seguro-predial": { name: "Seguro predial", owner: "Condomínio Jardim das Flores" },
      "inspecao-elevador": { name: "Certificado de inspeção do elevador", owner: "Condomínio Jardim das Flores" },
      "contrato-manutencao": { name: "Contrato de manutenção", owner: "Condomínio Jardim das Flores" },
    } as Record<string, { name: string; owner: string }>,
  },
  emailAlert: {
    label: "Alerta por e-mail",
    title: "Alvará sanitário vence em 7 dias",
    text: "Clínica Vida · aviso enviado ao responsável pelo item",
  },
  features: {
    heading: "Documentos, lotes e prazos em um só lugar",
    intro: "Organize a rotina que hoje fica espalhada entre planilhas, pastas e e-mails.",
    items: [
      {
        id: "centralized",
        title: "Tudo em um só lugar",
        text: "Alvarás, licenças, certidões, contratos e lotes em um inventário que a equipe consulta sem caçar em planilhas e e-mails.",
      },
      {
        id: "visible",
        title: "Prazos visíveis",
        text: "O que já venceu, o que vence nos próximos dias e o que está em dia, numa visão só: por empresa, responsável ou situação.",
      },
      {
        id: "alerts",
        title: "Alertas antes, não depois",
        text: "Avisos por e-mail com antecedência para renovar, revisar ou dar baixa antes de virar multa, interdição ou prejuízo.",
      },
      {
        id: "team",
        title: "Equipe com papéis",
        text: "Convide a equipe por e-mail e defina quem é proprietário, administrador, editor ou visualizador em cada empresa.",
      },
    ],
  },
  howItWorks: {
    heading: "Do cadastro ao alerta, em três passos",
    steps: [
      "Cadastre os itens (documentos ou lotes) e as datas de vencimento.",
      "Confirme as informações e quem deve ser avisado de cada prazo.",
      "Acompanhe no painel e receba os alertas antes de cada vencimento.",
    ],
    timelineLabel: "Antecedência padrão dos alertas por e-mail",
    timelineUnit: { one: "{days} dia", other: "{days} dias" },
    timelineDue: "vencimento",
    timelineNote:
      "Por padrão, os alertas chegam 30, 15, 7 e 1 dia antes e no dia do vencimento. As faixas são configuráveis por empresa.",
  },
  segments: {
    heading: "Para equipes que lidam com vencimentos",
    intro: "O mesmo painel serve para operações bem diferentes: muda o que você cadastra.",
    items: [
      {
        id: "health",
        title: "Clínicas e hospitais",
        examples: "Licença sanitária, alvará, lotes de medicamentos e certificados de equipamentos.",
      },
      {
        id: "accounting",
        title: "Contabilidade",
        examples: "Documentos e certidões dos clientes, alvarás e licenças de cada empresa atendida.",
      },
      {
        id: "construction",
        title: "Construção",
        examples: "Licenças de obra, certidões, contratos e seguros de cada empreendimento.",
      },
      {
        id: "security",
        title: "Segurança",
        examples: "Alvarás, licenças, certificados e renovações da operação.",
      },
      {
        id: "logistics",
        title: "Logística",
        examples: "Licenças, contratos e documentos da frota e da operação.",
      },
      {
        id: "condos",
        title: "Condomínios",
        examples: "Alvarás, seguros, contratos de manutenção e licenças do condomínio.",
      },
    ],
  },
  pricing: {
    heading: "Quanto custa não perder um prazo",
    intro: "Comece com 14 dias de teste grátis, sem cartão de crédito. Assine só se fizer sentido.",
    perMonth: "/ mês",
    members: "Até {count} membros",
    documents: "Até {count} documentos ativos",
    companies: "Até {count} empresas",
    companiesOne: "1 empresa",
    extraCompany: "Empresa adicional por R$ 19,90/mês",
    cta: "Começar grátis",
    allPlans: "Ver todos os planos",
  },
  faq: {
    heading: "Perguntas de quem controla prazos",
    items: [
      {
        question: "Por quais canais chegam os alertas e com quanta antecedência?",
        answer:
          "Por e-mail, em um resumo diário para o responsável por cada item. Por padrão os avisos chegam 30, 15, 7 e 1 dia antes do vencimento e no próprio dia; as faixas de antecedência são configuráveis por empresa.",
      },
      {
        question: "Posso controlar itens que não são documentos, como lotes de medicamentos?",
        answer:
          "Sim. Além de documentos, você cadastra produtos e lotes com identificador do lote, validade, quantidade de referência, local de armazenamento e responsável, e recebe os mesmos alertas de vencimento. É um controle de prazos, não um controle de estoque.",
      },
      {
        question: "Dá para separar por empresa, cliente ou unidade e convidar a equipe?",
        answer:
          "Sim. Cada empresa tem seu próprio painel, e você convida a equipe por e-mail definindo o papel de cada pessoa: proprietário, administrador, editor ou visualizador. Escritórios de contabilidade, por exemplo, podem manter uma empresa para cada cliente.",
      },
      {
        question: "Como começo: importo uma planilha ou cadastro manualmente?",
        answer:
          "Documentos são cadastrados manualmente, com a data de vencimento e o responsável. Lotes de produtos já cadastrados podem ser importados por arquivo CSV, até 100 lotes por arquivo.",
      },
      {
        question: "Preciso de cartão para criar conta? Como cancelo?",
        answer:
          "Não. O teste de 14 dias é grátis e sem cartão; ao fim dele, sem assinatura, o acesso fica somente leitura e seus dados continuam salvos. Se assinar, o cancelamento é feito no próprio painel, em “Gerenciar assinatura e faturas”, e vale a partir do próximo ciclo.",
      },
      {
        question: "Posso usar meus próprios documentos na demonstração?",
        answer: "A demonstração usa exemplos fictícios e não aceita arquivos reais.",
      },
      {
        question: "Como o painel define um vencimento próximo?",
        answer:
          "Na demonstração, o painel considera os próximos 30 dias, incluindo os documentos que vencem hoje.",
      },
    ],
  },
  finalCta: {
    heading: "Coloque o próximo vencimento sob controle",
    text: "14 dias de teste grátis, sem cartão de crédito.",
    cta: "Começar grátis",
  },
  nav: {
    ariaLabel: "Navegação principal",
    features: "Recursos",
    howItWorks: "Como funciona",
    segments: "Segmentos",
    faq: "FAQ",
    pricing: "Planos",
    signIn: "Entrar",
    createAccount: "Criar conta",
  },
  language: {
    label: "Idioma",
  },
  planDescriptions: {
    starter: "Para equipes pequenas que estão organizando a gestão de documentos.",
    pro: "Para equipes com mais responsáveis e documentos para acompanhar.",
    business: "Para operações com um inventário maior e várias equipes.",
  },
  pricingPage: {
    metaTitle: "Planos e contratação",
    metaDescription: "Compare os planos do Expirion e comece com 14 dias de teste grátis, sem cartão de crédito.",
    heading: "Planos do Expirion",
    intro: "Todos os planos começam com 14 dias de teste grátis, sem cartão de crédito. Você só assina se fizer sentido.",
    note: "Durante o teste valem os limites do plano Pro. Depois, a assinatura é mensal e o cancelamento, feito no próprio painel, vale a partir do próximo ciclo.",
    enterpriseText: "Converse com a ISL Digital sobre volume, acesso e condições comerciais.",
    enterpriseCta: "Falar com a ISL Digital",
  },
  demo: {
    metaTitle: "Demonstração",
    navLabel: "Menu da demonstração",
    overview: "Visão geral",
    documents: "Documentos",
    expirations: "Vencimentos",
    exampleCompany: "Empresa exemplo",
    demoEnvironment: "Ambiente de demonstração",
    home: "Página inicial",
    fictionalData: "Dados fictícios · Referência {date}",
    heading: "Visão geral",
    intro: "Acompanhe a situação documental da sua empresa.",
    metricsLabel: "Filtrar por situação",
    metrics: { all: "Documentos", valid: "Válidos", upcoming: "A vencer", expired: "Vencidos" },
    distribution: "Situação documental",
    byMonth: "Vencimentos por mês",
    filtered: "Documentos filtrados",
    upcomingTitle: "Próximos vencimentos",
    viewAllUpcoming: "Ver todos a vencer",
    searchLabel: "Buscar documentos",
    searchPlaceholder: "Nome ou categoria",
    search: "Buscar",
    noneFound: "Nenhum documento encontrado.",
    clearFilters: "Limpar filtros",
    columns: { document: "Documento", category: "Categoria", expiry: "Validade", status: "Status" },
    statusValid: "Válido",
    statusExpired: "Vencido",
    statusUpcoming: { one: "Em {days} dia", other: "Em {days} dias" },
    groups: {
      operatingPermit: { title: "Alvará de funcionamento", category: "Licenças" },
      businessInsurance: { title: "Seguro empresarial", category: "Seguros" },
      digitalCertificate: { title: "Certificado digital A1", category: "Certificados" },
      operatingLicense: { title: "Licença operacional", category: "Licenças" },
      safetyTraining: { title: "Treinamento de segurança", category: "Treinamentos" },
      registryCertificate: { title: "Certidão cadastral", category: "Certidões" },
    },
  },
  footer: {
    brand: "Expirion, feito pela ISL Digital · contato@expirion.cloud",
    terms: "Termos de Uso",
    privacy: "Política de Privacidade",
    dataDeletion: "Exclusão de dados",
    navLabel: "Termos, privacidade e dados",
  },
} as const;

/** Linhas de exemplo do painel do hero (dados fictícios, prazos relativos). */
export const heroPanelItems: HeroPanelItem[] = [
  { id: "alvara-padaria", segments: ["accounting"], featured: true, dueInDays: 3 },
  { id: "lote-clinica", segments: ["health"], featured: true, dueInDays: 6 },
  { id: "certidao-construtora", segments: ["construction"], featured: true, dueInDays: -2 },
  { id: "licenca-hospital", segments: ["health"], featured: true, dueInDays: 45 },
  { id: "alvara-sanitario-clinica", segments: ["health"], dueInDays: 7 },
  { id: "calibracao-hospital", segments: ["health"], dueInDays: 18 },
  { id: "certidao-cliente-padaria", segments: ["accounting"], dueInDays: 12 },
  { id: "alvara-cliente-loja", segments: ["accounting"], dueInDays: 5 },
  { id: "licenca-cliente-industria", segments: ["accounting"], dueInDays: 28 },
  { id: "licenca-obra", segments: ["construction"], dueInDays: 21 },
  { id: "seguro-obra", segments: ["construction"], dueInDays: 9 },
  { id: "contrato-empreitada", segments: ["construction"], dueInDays: 60 },
  { id: "seguro-predial", segments: ["condos"], dueInDays: 14 },
  { id: "inspecao-elevador", segments: ["condos"], dueInDays: 4 },
  { id: "contrato-manutencao", segments: ["condos"], dueInDays: 33 },
];

/** Total fictício exibido no cabeçalho do painel de exemplo. */
export const heroPanelMonitoredCount = 142;

/** Faixas padrão de antecedência dos alertas (services/document-notices.ts). */
export const alertTimelineDays = [30, 15, 7, 1] as const;

export function formatCopy(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match);
}

/** Plural correto via Intl.PluralRules ("1 dia/day/día" vs "7 dias/days/días"). */
export function formatPluralDays(
  days: number,
  locale: string,
  forms: { one: string; other: string },
): string {
  const category = new Intl.PluralRules(locale).select(days);
  const template = category === "one" ? forms.one : forms.other;
  return formatCopy(template, { days: formatLandingNumber(days, locale) });
}

export function formatLandingNumber(value: number, locale: string = landingLocale): string {
  return new Intl.NumberFormat(locale).format(value);
}

/** Prazo relativo via Intl no idioma ativo ("vence em 3 dias" etc.). */
export function formatDueInDays(
  days: number,
  locale: string = landingLocale,
  panel: { dueIn: string; overdue: string; dueToday: string } = landingCopy.panel,
): string {
  if (days === 0) return panel.dueToday;
  const relative = new Intl.RelativeTimeFormat(locale, { numeric: "always", style: "long" })
    .format(days, "day");
  return formatCopy(days > 0 ? panel.dueIn : panel.overdue, { relative });
}
