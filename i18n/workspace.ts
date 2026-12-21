// Dicionários do workspace (app logado): home/empresas, onboarding,
// dashboard, navegação (shell), campos compartilhados e o copy do módulo
// de produtos/lotes. pt-BR é a fonte; en/es são tipados a partir dele —
// chave faltante quebra a compilação.
//
// Tradução assistida — REVISÃO HUMANA NATIVA PENDENTE para en e es antes
// de divulgar cada idioma (mesmo status das superfícies públicas, ADR 0008).
//
// O workspace não tem prefixo de rota: o idioma vem de
// preferredLocale(organization.locale) nas páginas da organização e de
// preferredLocale() na home (cookie do seletor > organização > pt-BR).
// O copy de produtos continua morando em domain/product-monitoring-copy.ts
// (pt-BR); aqui ele é só traduzido, sem alterar domain/.
//
// Glossário (o mesmo de i18n/landing.ts): painel = dashboard · panel;
// vencimento = expiry · vencimiento; lote = batch · lote;
// responsável = assignee · responsable; empresa = company · empresa.

import { productCopy } from "../domain/product-monitoring-copy";
import type { Locale } from "./locales";

/** Alarga os literais do pt-BR mantendo as chaves. */
type Widen<T> = T extends string
  ? string
  : T extends readonly (infer U)[]
    ? readonly Widen<U>[]
    : { [K in keyof T]: Widen<T[K]> };

const ptBR = {
  /** Rótulo acessível do seletor de idioma do app. */
  languageLabel: "Idioma",
  home: {
    myAccount: "Minha conta",
    managePasskeys: "Gerenciar passkeys",
    backToCompanies: "← Minhas empresas",
    createAnotherTitle: "Criar outro painel",
    setupTitle: "Configure seu painel",
    setupIntro:
      "Use seu nome para gerenciar seus próprios prazos ou o nome da sua empresa para usar com a equipe.",
    invalidError: "Confira os dados e selecione um país e um fuso horário.",
    planPrefix: "Plano",
    planSuffix: "com 14 dias de teste grátis, sem cartão.",
    nameLabel: "Seu nome ou da sua empresa",
    countryLabel: "País",
    timezoneLabel: "Fuso horário",
    timezoneHelp: "Escolha sua cidade ou outra com o mesmo horário.",
    currencyLabel: "Moeda",
    localeLabel: "Idioma",
    createDashboard: "Criar painel",
    myCompanies: "Minhas empresas",
    chooseCompany: "Escolha a empresa que deseja abrir.",
    noCompanyAccess: "Você ainda não tem acesso a um painel de empresa.",
    openDashboard: "Abrir painel",
    signOut: "Sair",
    // Rótulos dos grupos de fuso de domain/workspace-location.ts (pt-BR),
    // traduzidos na exibição sem alterar domain/.
    timezoneGroups: {
      Brasil: "Brasil",
      África: "África",
      Américas: "Américas",
      Antártida: "Antártida",
      Ásia: "Ásia",
      Atlântico: "Atlântico",
      Austrália: "Austrália",
      Europa: "Europa",
      "Oceano Índico": "Oceano Índico",
      Pacífico: "Pacífico",
      Outros: "Outros",
    },
    utcLabel: "Tempo Universal Coordenado (UTC)",
  },
  shell: {
    overview: "Visão geral",
    companyArea: "Área da empresa",
    myCompanies: "Minhas empresas",
    myAccount: "Minha conta",
    passkeys: "Passkeys",
    signOut: "Sair",
    sections: {
      documentos: "Documentos",
      vencimentos: "Vencimentos",
      calendario: "Calendário",
      entidades: "Entidades",
      solicitacoes: "Solicitações",
      contratos: "Contratos",
      produtos: productCopy.title,
      relatorios: "Relatórios",
      auditoria: "Auditoria",
      configuracoes: "Configurações",
    },
  },
  dashboard: {
    activeDocuments: "Documentos ativos",
    valid: "Válidos",
    upcoming: "A vencer",
    expired: "Vencidos",
    pending: "Pendentes",
    upcomingExpiries: "Próximos vencimentos",
    viewExpiries: "Ver vencimentos",
    noUpcoming: "Nenhum vencimento próximo no período configurado.",
    newDocument: "Novo documento",
    noAccess: "Seu perfil ainda não tem acesso às ferramentas desta empresa.",
  },
  fields: {
    save: "Salvar",
    saveChanges: "Salvar alterações",
    cancelEdit: "Cancelar edição",
  },
  product: productCopy,
};

export type WorkspaceCopy = Widen<typeof ptBR>;
/** Mesmo formato de domain/product-monitoring-copy.ts, no idioma pedido. */
export type ProductCopy = WorkspaceCopy["product"];
export type SectionSlug = keyof WorkspaceCopy["shell"]["sections"];

const enProduct: ProductCopy = {
  title: "Product and Batch Expiry",
  saved: "Change saved.",
  error: "Check the fields and make sure this batch doesn't already exist for this product.",
  enable: "Enable module",
  disable: "Disable module",
  settings: "Track product expiry dates and record the actions your team takes.",
  newProduct: "Add product",
  editProduct: "Edit product",
  newBatch: "Add batch",
  editBatch: "Edit batch",
  products: "Registered products",
  noProducts: "No products registered.",
  noBatches: "No batches match the filters.",
  batches: "Batch monitoring",
  actions: "Action history",
  disposition: "Record action",
  emptyActions: "No actions recorded for this batch.",
  reference: "Declared quantity used to assess the impact of expiry.",
  alerts: "Days in advance, separated by commas",
  alertPriority:
    "The batch rule takes priority over the product rule, followed by the category and the default.",
  categories: "Product categories",
  saveCategory: "Save category and alert rule",
  standardAlert: "Default rule",
  filterSearch: "Product, batch, category, unit or assignee",
  customFields: "Additional fields (name=value per line)",
  openCalendar: "Open calendar",
  date: "Expiry date",
  operational: "Monitoring",
  active: "Active",
  closed: "Closed",
  all: "All",
  filter: "Filter",
  export: "Export CSV",
  calendar: "Expiry month",
  monitored: "Monitored batches",
  valid: "Within expiry date",
  upcoming: "Expiring soon",
  expired: "Expired",
  pending: "Awaiting action",
  days: "Days remaining",
  criticality: "Alert lead time",
  savedQuantityAt: "Quantity last updated",
  productFields: {
    name: "Product name",
    category: "Category",
    subcategory: "Subcategory",
    manufacturer: "Manufacturer",
    brand: "Brand",
    description: "Description",
    barcode: "Barcode",
    internalCode: "Internal code",
    registration: "Regulatory registration",
    unit: "Unit of measure",
    storage: "Storage conditions",
  },
  batchFields: {
    code: "Batch identifier",
    referenceQuantity: "Reference quantity",
    supplier: "Supplier",
    branch: "Business unit",
    location: "Storage location",
    notes: "Notes",
  },
  product: "Product",
  manufactured: "Manufactured",
  responsible: "Assignee",
  unassigned: "Unassigned",
  status: "Expiry status",
  open: "Open",
  lastAction: "Action",
  customDisposition: "Action name (if you choose Other)",
  linkedDocument: "Linked document",
  supportingDocument: "Supporting document",
  noLinkedDocument: "No document",
  productPhoto: "Product photo",
  batchFiles: "Batch images and attachments",
  uploadFile: "Upload file",
  photoHelp: "PNG or JPEG up to 500 KB. Uploading replaces the previous photo.",
  batchFileHelp: "PNG, JPEG or PDF up to 500 KB, up to 10 files per batch.",
  fileError: "Check the format, size and file limit.",
  noticeHistory: "Alert history on the platform",
  noNotices: "No alerts recorded for this batch.",
  recordedAt: "Alert date",
  escalated: "Expired with no action recorded",
  noticeEmail: "Email alerts",
  noticeEmailHelp:
    "Notices are sent to the assignee (owner, admin or editor with a verified email) or, if there is no assignee, to a company owner or admin.",
  enableEmail: "Enable email alerts",
  disableEmail: "Disable email alerts",
  delivery: "Email delivery",
  deliveryState: {
    pending: "Pending",
    sent: "Accepted by provider",
    failed: "Failed",
    skipped: "Skipped",
  },
  batchImport: "Import batches for existing products",
  csvFile: "CSV file",
  batchImportHelp:
    "Separate columns with semicolons and use dates in YYYY-MM-DD format. Enter the internal code of a registered product. The limit is 100 batches per file.",
  importError:
    "No batches were imported. Check the header, internal codes, dates and duplicate batches.",
};

const esProduct: ProductCopy = {
  title: "Vencimiento de productos y lotes",
  saved: "Cambio guardado.",
  error: "Revisa los campos y verifica que el lote no exista ya para este producto.",
  enable: "Activar módulo",
  disable: "Desactivar módulo",
  settings: "Controla los vencimientos de productos y registra las medidas adoptadas por el equipo.",
  newProduct: "Registrar producto",
  editProduct: "Editar producto",
  newBatch: "Registrar lote",
  editBatch: "Editar lote",
  products: "Productos registrados",
  noProducts: "Ningún producto registrado.",
  noBatches: "Ningún lote coincide con los filtros.",
  batches: "Monitoreo de lotes",
  actions: "Historial de medidas",
  disposition: "Registrar medida",
  emptyActions: "Ninguna medida registrada para este lote.",
  reference: "Cantidad declarada para evaluar el impacto del vencimiento.",
  alerts: "Días de anticipación, separados por comas",
  alertPriority:
    "La regla del lote tiene prioridad sobre la del producto, seguida por la categoría y la predeterminada.",
  categories: "Categorías de productos",
  saveCategory: "Guardar categoría y regla de alerta",
  standardAlert: "Regla predeterminada",
  filterSearch: "Producto, lote, categoría, unidad o responsable",
  customFields: "Campos adicionales (nombre=valor por línea)",
  openCalendar: "Abrir calendario",
  date: "Vencimiento",
  operational: "Monitoreo",
  active: "Activo",
  closed: "Cerrado",
  all: "Todos",
  filter: "Filtrar",
  export: "Exportar CSV",
  calendar: "Mes de vencimiento",
  monitored: "Lotes monitoreados",
  valid: "Dentro del vencimiento",
  upcoming: "Próximos a vencer",
  expired: "Vencidos",
  pending: "En espera de medidas",
  days: "Días restantes",
  criticality: "Anticipación de la alerta",
  savedQuantityAt: "Última actualización de la cantidad",
  productFields: {
    name: "Nombre del producto",
    category: "Categoría",
    subcategory: "Subcategoría",
    manufacturer: "Fabricante",
    brand: "Marca",
    description: "Descripción",
    barcode: "Código de barras",
    internalCode: "Código interno",
    registration: "Registro regulatorio",
    unit: "Unidad de medida",
    storage: "Condiciones de almacenamiento",
  },
  batchFields: {
    code: "Identificador del lote",
    referenceQuantity: "Cantidad de referencia",
    supplier: "Proveedor",
    branch: "Unidad empresarial",
    location: "Lugar de almacenamiento",
    notes: "Observaciones",
  },
  product: "Producto",
  manufactured: "Fabricación",
  responsible: "Responsable",
  unassigned: "Sin responsable",
  status: "Estado del vencimiento",
  open: "Abrir",
  lastAction: "Medida",
  customDisposition: "Nombre de la medida (si eliges Otra)",
  linkedDocument: "Documento vinculado",
  supportingDocument: "Documento de respaldo",
  noLinkedDocument: "Sin documento",
  productPhoto: "Fotografía del producto",
  batchFiles: "Imágenes y adjuntos del lote",
  uploadFile: "Subir archivo",
  photoHelp: "PNG o JPEG de hasta 500 KB. La subida reemplaza la fotografía anterior.",
  batchFileHelp: "PNG, JPEG o PDF de hasta 500 KB, con hasta 10 archivos por lote.",
  fileError: "Revisa el formato, el tamaño y el límite de archivos.",
  noticeHistory: "Historial de alertas en la plataforma",
  noNotices: "Ninguna alerta registrada para este lote.",
  recordedAt: "Fecha de la alerta",
  escalated: "Vencido y sin medida registrada",
  noticeEmail: "Alertas por correo",
  noticeEmailHelp:
    "Los avisos se envían al responsable (propietario, administrador o editor con correo verificado) o, sin responsable, a un propietario o administrador de la empresa.",
  enableEmail: "Activar alertas por correo",
  disableEmail: "Desactivar alertas por correo",
  delivery: "Envío por correo",
  deliveryState: {
    pending: "Pendiente",
    sent: "Aceptado por el proveedor",
    failed: "Falló",
    skipped: "Omitido",
  },
  batchImport: "Importar lotes de productos existentes",
  csvFile: "Archivo CSV",
  batchImportHelp:
    "Separa las columnas con punto y coma y usa fechas en formato AAAA-MM-DD. Indica el código interno de un producto registrado. El límite es de 100 lotes por archivo.",
  importError:
    "No se importó ningún lote. Revisa el encabezado, los códigos internos, las fechas y los lotes duplicados.",
};

// Revisão humana nativa pendente (en).
const en: WorkspaceCopy = {
  languageLabel: "Language",
  home: {
    myAccount: "My account",
    managePasskeys: "Manage passkeys",
    backToCompanies: "← My companies",
    createAnotherTitle: "Create another dashboard",
    setupTitle: "Set up your dashboard",
    setupIntro:
      "Use your own name to track your personal deadlines, or your company name to use it with your team.",
    invalidError: "Check the details and select a country and a time zone.",
    planPrefix: "Plan",
    planSuffix: "with a 14-day free trial, no card required.",
    nameLabel: "Your name or your company's name",
    countryLabel: "Country",
    timezoneLabel: "Time zone",
    timezoneHelp: "Choose your city or another one in the same time zone.",
    currencyLabel: "Currency",
    localeLabel: "Language",
    createDashboard: "Create dashboard",
    myCompanies: "My companies",
    chooseCompany: "Choose the company you want to open.",
    noCompanyAccess: "You don't have access to a company dashboard yet.",
    openDashboard: "Open dashboard",
    signOut: "Sign out",
    timezoneGroups: {
      Brasil: "Brazil",
      África: "Africa",
      Américas: "Americas",
      Antártida: "Antarctica",
      Ásia: "Asia",
      Atlântico: "Atlantic",
      Austrália: "Australia",
      Europa: "Europe",
      "Oceano Índico": "Indian Ocean",
      Pacífico: "Pacific",
      Outros: "Other",
    },
    utcLabel: "Coordinated Universal Time (UTC)",
  },
  shell: {
    overview: "Overview",
    companyArea: "Company area",
    myCompanies: "My companies",
    myAccount: "My account",
    passkeys: "Passkeys",
    signOut: "Sign out",
    sections: {
      documentos: "Documents",
      vencimentos: "Expiries",
      calendario: "Calendar",
      entidades: "Entities",
      solicitacoes: "Requests",
      contratos: "Contracts",
      produtos: enProduct.title,
      relatorios: "Reports",
      auditoria: "Audit",
      configuracoes: "Settings",
    },
  },
  dashboard: {
    activeDocuments: "Active documents",
    valid: "Valid",
    upcoming: "Due soon",
    expired: "Expired",
    pending: "Pending",
    upcomingExpiries: "Upcoming expiries",
    viewExpiries: "View expiries",
    noUpcoming: "No upcoming expiries in the configured period.",
    newDocument: "New document",
    noAccess: "Your profile doesn't have access to this company's tools yet.",
  },
  fields: {
    save: "Save",
    saveChanges: "Save changes",
    cancelEdit: "Cancel editing",
  },
  product: enProduct,
};

// Revisão humana nativa pendente (es).
const es: WorkspaceCopy = {
  languageLabel: "Idioma",
  home: {
    myAccount: "Mi cuenta",
    managePasskeys: "Gestionar passkeys",
    backToCompanies: "← Mis empresas",
    createAnotherTitle: "Crear otro panel",
    setupTitle: "Configura tu panel",
    setupIntro:
      "Usa tu nombre para gestionar tus propios plazos o el nombre de tu empresa para usarlo con el equipo.",
    invalidError: "Revisa los datos y selecciona un país y una zona horaria.",
    planPrefix: "Plan",
    planSuffix: "con 14 días de prueba gratis, sin tarjeta.",
    nameLabel: "Tu nombre o el de tu empresa",
    countryLabel: "País",
    timezoneLabel: "Zona horaria",
    timezoneHelp: "Elige tu ciudad u otra con el mismo horario.",
    currencyLabel: "Moneda",
    localeLabel: "Idioma",
    createDashboard: "Crear panel",
    myCompanies: "Mis empresas",
    chooseCompany: "Elige la empresa que quieres abrir.",
    noCompanyAccess: "Todavía no tienes acceso a un panel de empresa.",
    openDashboard: "Abrir panel",
    signOut: "Salir",
    timezoneGroups: {
      Brasil: "Brasil",
      África: "África",
      Américas: "Américas",
      Antártida: "Antártida",
      Ásia: "Asia",
      Atlântico: "Atlántico",
      Austrália: "Australia",
      Europa: "Europa",
      "Oceano Índico": "Océano Índico",
      Pacífico: "Pacífico",
      Outros: "Otros",
    },
    utcLabel: "Tiempo Universal Coordinado (UTC)",
  },
  shell: {
    overview: "Resumen",
    companyArea: "Área de la empresa",
    myCompanies: "Mis empresas",
    myAccount: "Mi cuenta",
    passkeys: "Passkeys",
    signOut: "Salir",
    sections: {
      documentos: "Documentos",
      vencimentos: "Vencimientos",
      calendario: "Calendario",
      entidades: "Entidades",
      solicitacoes: "Solicitudes",
      contratos: "Contratos",
      produtos: esProduct.title,
      relatorios: "Informes",
      auditoria: "Auditoría",
      configuracoes: "Configuración",
    },
  },
  dashboard: {
    activeDocuments: "Documentos activos",
    valid: "Válidos",
    upcoming: "Por vencer",
    expired: "Vencidos",
    pending: "Pendientes",
    upcomingExpiries: "Próximos vencimientos",
    viewExpiries: "Ver vencimientos",
    noUpcoming: "Ningún vencimiento próximo en el período configurado.",
    newDocument: "Nuevo documento",
    noAccess: "Tu perfil todavía no tiene acceso a las herramientas de esta empresa.",
  },
  fields: {
    save: "Guardar",
    saveChanges: "Guardar cambios",
    cancelEdit: "Cancelar edición",
  },
  product: esProduct,
};

export const workspaceDictionaries: Record<Locale, WorkspaceCopy> = {
  "pt-BR": ptBR,
  en,
  es,
};

/** Dicionário do workspace no idioma pedido (pt-BR é a fonte). */
export function workspaceCopyFor(locale: Locale): WorkspaceCopy {
  return workspaceDictionaries[locale];
}

/** productCopy (domain/product-monitoring-copy.ts) no idioma pedido. */
export function productCopyFor(locale: Locale): ProductCopy {
  return workspaceDictionaries[locale].product;
}

/** Título de uma seção do shell no idioma pedido. */
export function sectionTitle(locale: Locale, section: SectionSlug): string {
  return workspaceDictionaries[locale].shell.sections[section];
}
