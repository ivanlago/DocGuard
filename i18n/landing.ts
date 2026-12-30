// Dicionários en/es das superfícies públicas, tipados a partir do pt-BR
// (app/public/landing-copy.ts): chave faltante ou placeholder divergente
// quebra a compilação/testes. Tradução assistida — revisão humana nativa
// pendente antes de divulgar cada idioma (ver ADR 0008 e PLAN.md).
//
// Glossário: vencimento = expiry/expiration · vencimiento; alvará =
// permit/license · licencia/permisos; lote = batch · lote; responsável =
// assignee · responsable; certidão = certificate · certificado.

import { landingCopy } from "../app/public/landing-copy";
import type { Locale } from "./locales";

/** Alarga os literais do pt-BR mantendo chaves e ids. */
type Widen<T> = T extends string
  ? string
  : T extends readonly (infer U)[]
    ? readonly Widen<U>[]
    : { [K in keyof T]: K extends "id" ? T[K] : Widen<T[K]> };

export type LandingCopy = Widen<typeof landingCopy>;

const en: LandingCopy = {
  meta: {
    title: "Expirion | Expiry tracking for documents and batches",
    description:
      "Permits, licenses, certificates, contracts and medication batches in one dashboard, with email alerts before every expiry date. 14-day free trial, no card required.",
  },
  hero: {
    badge: "For companies that cannot miss a deadline",
    title: "No important expiry date slips by unnoticed",
    subtitle:
      "Permits, licenses, certificates, contracts and medication batches in one dashboard, with alerts before every expiry date, so your team can act in time.",
    primaryCta: "Start free",
    secondaryCta: "See the demo",
    proof: [
      "14-day free trial, no credit card",
      "Automatic email alerts",
      "Team roles and permissions",
    ],
  },
  panel: {
    ariaLabel: "Example of the Expirion dashboard with fictional items from several industries",
    domain: "expirion.cloud",
    brandAlt: "",
    heading: "Expiry overview",
    monitoredItems: "{count} items monitored",
    newItem: "+ New item",
    tabsLabel: "Examples by industry",
    tabs: {
      all: "All",
      health: "Healthcare",
      accounting: "Accounting",
      construction: "Construction",
      condos: "Condos",
    },
    dueIn: "expires {relative}",
    overdue: "expired {relative}",
    dueToday: "expires today",
    fictionalNote: "Example with fictional data",
    items: {
      "alvara-padaria": { name: "Operating permit", owner: "Central Bakery" },
      "lote-clinica": { name: "Medication batch", owner: "Vida Clinic" },
      "certidao-construtora": { name: "Clearance certificate", owner: "Alfa Construction" },
      "licenca-hospital": { name: "Health license", owner: "Santa Clara Hospital" },
      "alvara-sanitario-clinica": { name: "Sanitary permit", owner: "Vida Clinic" },
      "calibracao-hospital": { name: "Equipment calibration certificate", owner: "Santa Clara Hospital" },
      "certidao-cliente-padaria": { name: "Tax clearance certificate", owner: "Client: Central Bakery" },
      "alvara-cliente-loja": { name: "Operating permit", owner: "Client: Horizonte Store" },
      "licenca-cliente-industria": { name: "Environmental license", owner: "Client: Vetor Industries" },
      "licenca-obra": { name: "Construction permit", owner: "Parque Residential" },
      "seguro-obra": { name: "Construction insurance", owner: "Alfa Construction" },
      "contrato-empreitada": { name: "Construction contract", owner: "Alfa Construction" },
      "seguro-predial": { name: "Building insurance", owner: "Jardim das Flores Condo" },
      "inspecao-elevador": { name: "Elevator inspection certificate", owner: "Jardim das Flores Condo" },
      "contrato-manutencao": { name: "Maintenance contract", owner: "Jardim das Flores Condo" },
    },
  },
  emailAlert: {
    label: "Email alert",
    title: "Sanitary permit expires in 7 days",
    text: "Vida Clinic · notice sent to the item's assignee",
  },
  features: {
    heading: "Documents, batches and deadlines in one place",
    intro: "Organize the routine that today is scattered across spreadsheets, folders and inboxes.",
    items: [
      {
        id: "centralized",
        title: "Everything in one place",
        text: "Permits, licenses, certificates, contracts and batches in one inventory your team can check without digging through spreadsheets and email.",
      },
      {
        id: "visible",
        title: "Deadlines in plain sight",
        text: "What has expired, what expires in the next few days and what is up to date, in a single view: by company, assignee or status.",
      },
      {
        id: "alerts",
        title: "Alerts before, not after",
        text: "Email notices in advance, so you can renew, review or write off before it becomes a fine, a shutdown or a loss.",
      },
      {
        id: "team",
        title: "Team roles",
        text: "Invite your team by email and set who is owner, admin, editor or viewer in each company.",
      },
    ],
  },
  howItWorks: {
    heading: "From registration to alert, in three steps",
    steps: [
      "Register the items (documents or batches) and their expiry dates.",
      "Confirm the details and who should be notified about each deadline.",
      "Track everything on the dashboard and get alerts before each expiry date.",
    ],
    timelineLabel: "Default email alert lead times",
    timelineUnit: { one: "{days} day", other: "{days} days" },
    timelineDue: "expiry",
    timelineNote:
      "By default, alerts arrive 30, 15, 7 and 1 day before and on the expiry date itself. Lead times are configurable per company.",
  },
  segments: {
    heading: "For teams that deal with expiry dates",
    intro: "The same dashboard serves very different operations: what changes is what you register.",
    items: [
      {
        id: "health",
        title: "Clinics and hospitals",
        examples: "Health license, permits, medication batches and equipment certificates.",
      },
      {
        id: "accounting",
        title: "Accounting firms",
        examples: "Client documents and certificates, permits and licenses for every company you serve.",
      },
      {
        id: "construction",
        title: "Construction",
        examples: "Construction permits, certificates, contracts and insurance for each project.",
      },
      {
        id: "security",
        title: "Security",
        examples: "Permits, licenses, certificates and renewals across the operation.",
      },
      {
        id: "logistics",
        title: "Logistics",
        examples: "Licenses, contracts and documents for the fleet and the operation.",
      },
      {
        id: "condos",
        title: "Condos and property management",
        examples: "Permits, insurance, maintenance contracts and condo licenses.",
      },
    ],
  },
  pricing: {
    heading: "What it costs to never miss a deadline",
    intro: "Start with a 14-day free trial, no credit card. Subscribe only if it makes sense.",
    perMonth: "/ month",
    members: "Up to {count} members",
    documents: "Up to {count} active documents",
    companies: "Up to {count} companies",
    companiesOne: "1 company",
    extraCompany: "Additional company for US$ 5/month",
    cta: "Start free",
    allPlans: "See all plans",
  },
  faq: {
    heading: "Questions from people who track deadlines",
    items: [
      {
        question: "How do alerts arrive, and how far in advance?",
        answer:
          "By email, in a daily summary to the assignee of each item. By default, notices arrive 30, 15, 7 and 1 day before the expiry date and on the day itself; lead times are configurable per company.",
      },
      {
        question: "Can I track items that are not documents, like medication batches?",
        answer:
          "Yes. Besides documents, you register products and batches with batch identifier, expiry date, reference quantity, storage location and assignee, and receive the same expiry alerts. It is deadline tracking, not inventory control.",
      },
      {
        question: "Can I separate by company, client or unit and invite my team?",
        answer:
          "Yes. Each company has its own dashboard, and you invite the team by email setting each person's role: owner, admin, editor or viewer. Accounting firms, for example, can keep one company per client.",
      },
      {
        question: "How do I start: import a spreadsheet or register manually?",
        answer:
          "Documents are registered manually, with the expiry date and assignee. Batches of already-registered products can be imported via CSV file, up to 100 batches per file.",
      },
      {
        question: "Do I need a card to create an account? How do I cancel?",
        answer:
          "No. The 14-day trial is free and requires no card; at the end, without a subscription, access becomes read-only and your data stays saved. If you subscribe, cancellation is done in the dashboard itself, under “Manage subscription and invoices”, and takes effect from the next cycle.",
      },
      {
        question: "Can I use my own documents in the demo?",
        answer: "The demo uses fictional examples and does not accept real files.",
      },
      {
        question: "How does the dashboard define an upcoming expiry?",
        answer: "In the demo, the dashboard considers the next 30 days, including documents expiring today.",
      },
    ],
  },
  finalCta: {
    heading: "Put the next expiry date under control",
    text: "14-day free trial, no credit card.",
    cta: "Start free",
  },
  nav: {
    ariaLabel: "Main navigation",
    features: "Features",
    howItWorks: "How it works",
    segments: "Industries",
    faq: "FAQ",
    pricing: "Pricing",
    signIn: "Sign in",
    createAccount: "Create account",
  },
  language: { label: "Language" },
  planDescriptions: {
    starter: "For small teams getting document management organized.",
    pro: "For teams with more assignees and documents to track.",
    business: "For operations with a larger inventory and several teams.",
  },
  pricingPage: {
    metaTitle: "Plans and subscription",
    metaDescription: "Compare Expirion plans and start with a 14-day free trial, no credit card.",
    heading: "Expirion plans",
    intro: "Every plan starts with a 14-day free trial, no credit card. You only subscribe if it makes sense.",
    note: "During the trial, Pro plan limits apply. After that, the subscription is monthly and cancellation, done in the dashboard itself, takes effect from the next cycle.",
    enterpriseText: "Talk to ISL Digital about volume, access and commercial terms.",
    enterpriseCta: "Talk to ISL Digital",
  },
  demo: {
    metaTitle: "Demo",
    navLabel: "Demo menu",
    overview: "Overview",
    documents: "Documents",
    expirations: "Expirations",
    exampleCompany: "Example company",
    demoEnvironment: "Demo environment",
    home: "Home page",
    fictionalData: "Fictional data · Reference {date}",
    heading: "Overview",
    intro: "Track your company's document status.",
    metricsLabel: "Filter by status",
    metrics: { all: "Documents", valid: "Valid", upcoming: "Expiring soon", expired: "Expired" },
    distribution: "Document status",
    byMonth: "Expirations by month",
    filtered: "Filtered documents",
    upcomingTitle: "Upcoming expirations",
    viewAllUpcoming: "See all expiring soon",
    searchLabel: "Search documents",
    searchPlaceholder: "Name or category",
    search: "Search",
    noneFound: "No documents found.",
    clearFilters: "Clear filters",
    columns: { document: "Document", category: "Category", expiry: "Expiry", status: "Status" },
    statusValid: "Valid",
    statusExpired: "Expired",
    statusUpcoming: { one: "In {days} day", other: "In {days} days" },
    groups: {
      operatingPermit: { title: "Operating permit", category: "Licenses" },
      businessInsurance: { title: "Business insurance", category: "Insurance" },
      digitalCertificate: { title: "A1 digital certificate", category: "Certificates" },
      operatingLicense: { title: "Operating license", category: "Licenses" },
      safetyTraining: { title: "Safety training", category: "Training" },
      registryCertificate: { title: "Registry certificate", category: "Certificates" },
    },
  },
  footer: {
    brand: "Expirion, made by ISL Digital · contato@expirion.cloud",
    terms: "Terms of Use",
    privacy: "Privacy Policy",
    dataDeletion: "Data deletion",
    navLabel: "Terms, privacy and data",
  },
};

const es: LandingCopy = {
  meta: {
    title: "Expirion | Control de vencimientos de documentos y lotes",
    description:
      "Licencias, permisos, certificados, contratos y lotes de medicamentos en un solo panel, con alertas por correo antes de cada vencimiento. Prueba gratis de 14 días, sin tarjeta.",
  },
  hero: {
    badge: "Para empresas que no pueden perder un plazo",
    title: "Ningún vencimiento importante pasa desapercibido",
    subtitle:
      "Licencias, permisos, certificados, contratos y lotes de medicamentos en un solo panel, con alertas antes de cada vencimiento, para que tu equipo actúe a tiempo.",
    primaryCta: "Empezar gratis",
    secondaryCta: "Ver la demostración",
    proof: [
      "14 días de prueba gratis, sin tarjeta de crédito",
      "Alertas automáticos por correo",
      "Equipo con roles y permisos",
    ],
  },
  panel: {
    ariaLabel: "Ejemplo del panel de Expirion con elementos ficticios de varios sectores",
    domain: "expirion.cloud",
    brandAlt: "",
    heading: "Resumen de vencimientos",
    monitoredItems: "{count} elementos monitoreados",
    newItem: "+ Nuevo elemento",
    tabsLabel: "Ejemplos por sector",
    tabs: {
      all: "Todos",
      health: "Salud",
      accounting: "Contabilidad",
      construction: "Construcción",
      condos: "Condominios",
    },
    dueIn: "vence {relative}",
    overdue: "venció {relative}",
    dueToday: "vence hoy",
    fictionalNote: "Ejemplo con datos ficticios",
    items: {
      "alvara-padaria": { name: "Licencia de funcionamiento", owner: "Panadería Central" },
      "lote-clinica": { name: "Lote de medicamento", owner: "Clínica Vida" },
      "certidao-construtora": { name: "Certificado de cumplimiento", owner: "Constructora Alfa" },
      "licenca-hospital": { name: "Licencia sanitaria", owner: "Hospital Santa Clara" },
      "alvara-sanitario-clinica": { name: "Permiso sanitario", owner: "Clínica Vida" },
      "calibracao-hospital": { name: "Certificado de calibración de equipos", owner: "Hospital Santa Clara" },
      "certidao-cliente-padaria": { name: "Certificado de deuda fiscal", owner: "Cliente: Panadería Central" },
      "alvara-cliente-loja": { name: "Licencia de funcionamiento", owner: "Cliente: Tienda Horizonte" },
      "licenca-cliente-industria": { name: "Licencia ambiental", owner: "Cliente: Industria Vetor" },
      "licenca-obra": { name: "Licencia de obra", owner: "Residencial Parque" },
      "seguro-obra": { name: "Seguro de obra", owner: "Constructora Alfa" },
      "contrato-empreitada": { name: "Contrato de construcción", owner: "Constructora Alfa" },
      "seguro-predial": { name: "Seguro del edificio", owner: "Condominio Jardín de las Flores" },
      "inspecao-elevador": { name: "Certificado de inspección del ascensor", owner: "Condominio Jardín de las Flores" },
      "contrato-manutencao": { name: "Contrato de mantenimiento", owner: "Condominio Jardín de las Flores" },
    },
  },
  emailAlert: {
    label: "Alerta por correo",
    title: "El permiso sanitario vence en 7 días",
    text: "Clínica Vida · aviso enviado al responsable del elemento",
  },
  features: {
    heading: "Documentos, lotes y plazos en un solo lugar",
    intro: "Organiza la rutina que hoy está repartida entre planillas, carpetas y correos.",
    items: [
      {
        id: "centralized",
        title: "Todo en un solo lugar",
        text: "Licencias, permisos, certificados, contratos y lotes en un inventario que el equipo consulta sin buscar en planillas y correos.",
      },
      {
        id: "visible",
        title: "Plazos a la vista",
        text: "Lo que ya venció, lo que vence en los próximos días y lo que está al día, en una sola vista: por empresa, responsable o estado.",
      },
      {
        id: "alerts",
        title: "Alertas antes, no después",
        text: "Avisos por correo con anticipación para renovar, revisar o dar de baja antes de que se convierta en multa, clausura o pérdida.",
      },
      {
        id: "team",
        title: "Equipo con roles",
        text: "Invita a tu equipo por correo y define quién es propietario, administrador, editor o visualizador en cada empresa.",
      },
    ],
  },
  howItWorks: {
    heading: "Del registro a la alerta, en tres pasos",
    steps: [
      "Registra los elementos (documentos o lotes) y las fechas de vencimiento.",
      "Confirma la información y quién debe ser avisado de cada plazo.",
      "Sigue todo en el panel y recibe los alertas antes de cada vencimiento.",
    ],
    timelineLabel: "Anticipación predeterminada de los alertas por correo",
    timelineUnit: { one: "{days} día", other: "{days} días" },
    timelineDue: "vencimiento",
    timelineNote:
      "Por defecto, los alertas llegan 30, 15, 7 y 1 día antes y el propio día del vencimiento. Los plazos son configurables por empresa.",
  },
  segments: {
    heading: "Para equipos que lidian con vencimientos",
    intro: "El mismo panel sirve para operaciones muy distintas: cambia lo que registras.",
    items: [
      {
        id: "health",
        title: "Clínicas y hospitales",
        examples: "Licencia sanitaria, permisos, lotes de medicamentos y certificados de equipos.",
      },
      {
        id: "accounting",
        title: "Contabilidad",
        examples: "Documentos y certificados de los clientes, licencias y permisos de cada empresa atendida.",
      },
      {
        id: "construction",
        title: "Construcción",
        examples: "Licencias de obra, certificados, contratos y seguros de cada proyecto.",
      },
      {
        id: "security",
        title: "Seguridad",
        examples: "Licencias, permisos, certificados y renovaciones de la operación.",
      },
      {
        id: "logistics",
        title: "Logística",
        examples: "Licencias, contratos y documentos de la flota y de la operación.",
      },
      {
        id: "condos",
        title: "Condominios",
        examples: "Licencias, seguros, contratos de mantenimiento y permisos del condominio.",
      },
    ],
  },
  pricing: {
    heading: "Cuánto cuesta no perder un plazo",
    intro: "Empieza con 14 días de prueba gratis, sin tarjeta de crédito. Suscríbete solo si tiene sentido.",
    perMonth: "/ mes",
    members: "Hasta {count} miembros",
    documents: "Hasta {count} documentos activos",
    companies: "Hasta {count} empresas",
    companiesOne: "1 empresa",
    extraCompany: "Empresa adicional por US$ 5/mes",
    cta: "Empezar gratis",
    allPlans: "Ver todos los planes",
  },
  faq: {
    heading: "Preguntas de quien controla plazos",
    items: [
      {
        question: "¿Por qué canales llegan los alertas y con cuánta anticipación?",
        answer:
          "Por correo, en un resumen diario para el responsable de cada elemento. Por defecto, los avisos llegan 30, 15, 7 y 1 día antes del vencimiento y el propio día; los plazos de anticipación son configurables por empresa.",
      },
      {
        question: "¿Puedo controlar elementos que no son documentos, como lotes de medicamentos?",
        answer:
          "Sí. Además de documentos, registras productos y lotes con identificador del lote, vencimiento, cantidad de referencia, lugar de almacenamiento y responsable, y recibes los mismos alertas de vencimiento. Es un control de plazos, no un control de inventario.",
      },
      {
        question: "¿Puedo separar por empresa, cliente o unidad e invitar al equipo?",
        answer:
          "Sí. Cada empresa tiene su propio panel, e invitas al equipo por correo definiendo el rol de cada persona: propietario, administrador, editor o visualizador. Los estudios contables, por ejemplo, pueden mantener una empresa por cada cliente.",
      },
      {
        question: "¿Cómo empiezo: importo una planilla o registro manualmente?",
        answer:
          "Los documentos se registran manualmente, con la fecha de vencimiento y el responsable. Los lotes de productos ya registrados pueden importarse por archivo CSV, hasta 100 lotes por archivo.",
      },
      {
        question: "¿Necesito tarjeta para crear la cuenta? ¿Cómo cancelo?",
        answer:
          "No. La prueba de 14 días es gratis y sin tarjeta; al final, sin suscripción, el acceso queda en solo lectura y tus datos siguen guardados. Si te suscribes, la cancelación se hace en el propio panel, en «Gestionar suscripción y facturas», y vale a partir del próximo ciclo.",
      },
      {
        question: "¿Puedo usar mis propios documentos en la demostración?",
        answer: "La demostración usa ejemplos ficticios y no acepta archivos reales.",
      },
      {
        question: "¿Cómo define el panel un vencimiento próximo?",
        answer: "En la demostración, el panel considera los próximos 30 días, incluidos los documentos que vencen hoy.",
      },
    ],
  },
  finalCta: {
    heading: "Pon el próximo vencimiento bajo control",
    text: "14 días de prueba gratis, sin tarjeta de crédito.",
    cta: "Empezar gratis",
  },
  nav: {
    ariaLabel: "Navegación principal",
    features: "Funciones",
    howItWorks: "Cómo funciona",
    segments: "Sectores",
    faq: "FAQ",
    pricing: "Planes",
    signIn: "Ingresar",
    createAccount: "Crear cuenta",
  },
  language: { label: "Idioma" },
  planDescriptions: {
    starter: "Para equipos pequeños que están organizando la gestión de documentos.",
    pro: "Para equipos con más responsables y documentos que seguir.",
    business: "Para operaciones con un inventario mayor y varios equipos.",
  },
  pricingPage: {
    metaTitle: "Planes y contratación",
    metaDescription: "Compara los planes de Expirion y empieza con 14 días de prueba gratis, sin tarjeta de crédito.",
    heading: "Planes de Expirion",
    intro: "Todos los planes empiezan con 14 días de prueba gratis, sin tarjeta de crédito. Solo te suscribes si tiene sentido.",
    note: "Durante la prueba valen los límites del plan Pro. Después, la suscripción es mensual y la cancelación, hecha en el propio panel, vale a partir del próximo ciclo.",
    enterpriseText: "Habla con ISL Digital sobre volumen, acceso y condiciones comerciales.",
    enterpriseCta: "Hablar con ISL Digital",
  },
  demo: {
    metaTitle: "Demostración",
    navLabel: "Menú de la demostración",
    overview: "Resumen",
    documents: "Documentos",
    expirations: "Vencimientos",
    exampleCompany: "Empresa de ejemplo",
    demoEnvironment: "Entorno de demostración",
    home: "Página principal",
    fictionalData: "Datos ficticios · Referencia {date}",
    heading: "Resumen",
    intro: "Sigue el estado documental de tu empresa.",
    metricsLabel: "Filtrar por estado",
    metrics: { all: "Documentos", valid: "Válidos", upcoming: "Por vencer", expired: "Vencidos" },
    distribution: "Estado documental",
    byMonth: "Vencimientos por mes",
    filtered: "Documentos filtrados",
    upcomingTitle: "Próximos vencimientos",
    viewAllUpcoming: "Ver todos por vencer",
    searchLabel: "Buscar documentos",
    searchPlaceholder: "Nombre o categoría",
    search: "Buscar",
    noneFound: "No se encontraron documentos.",
    clearFilters: "Limpiar filtros",
    columns: { document: "Documento", category: "Categoría", expiry: "Vencimiento", status: "Estado" },
    statusValid: "Válido",
    statusExpired: "Vencido",
    statusUpcoming: { one: "En {days} día", other: "En {days} días" },
    groups: {
      operatingPermit: { title: "Licencia de funcionamiento", category: "Licencias" },
      businessInsurance: { title: "Seguro empresarial", category: "Seguros" },
      digitalCertificate: { title: "Certificado digital A1", category: "Certificados" },
      operatingLicense: { title: "Licencia operativa", category: "Licencias" },
      safetyTraining: { title: "Capacitación de seguridad", category: "Capacitaciones" },
      registryCertificate: { title: "Certificado registral", category: "Certificados" },
    },
  },
  footer: {
    brand: "Expirion, hecho por ISL Digital · contato@expirion.cloud",
    terms: "Términos de Uso",
    privacy: "Política de Privacidad",
    dataDeletion: "Eliminación de datos",
    navLabel: "Términos, privacidad y datos",
  },
};

export const landingDictionaries: Record<Locale, LandingCopy> = {
  "pt-BR": landingCopy as LandingCopy,
  en,
  es,
};

export function getLandingCopy(locale: Locale): LandingCopy {
  return landingDictionaries[locale];
}
