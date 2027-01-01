/**
 * Curated Office Skills catalog for Gemini for Msft.
 * Combines the featured Claude-for-Office core skills, Anthropic official document skills,
 * and the full office skill collection from https://github.com/claude-office-skills/skills.
 */

export interface OfficeSkill {
  id: string
  command: string
  title: string
  category: string
  description: string
  prompt: string
  builtin?: boolean
  featured?: boolean
  featuredHosts?: Array<'Word' | 'Excel' | 'PowerPoint' | 'Outlook'>
}

export const BUILTIN_SKILLS: OfficeSkill[] = [
  // ===========================================================================
  // DESTACADAS WORD (visibles al iniciar en Microsoft Word)
  // ===========================================================================
  {
    id: 'builtin-check-doc',
    command: '/check-doc',
    title: 'Revisar documento',
    category: 'Destacadas',
    description: 'Audita erratas, estructura, formato, tipografía e interlineado.',
    prompt:
      'Inspecciona el documento abierto y realiza una auditoría completa: detecta erratas, incoherencias de estilo, problemas de jerarquía de títulos, tipografía, interlineado o formato de tablas. Presenta los hallazgos ordenados por prioridad citando cada Párrafo #N y propón o aplica las correcciones.',
    builtin: true,
    featured: true,
    featuredHosts: ['Word'],
  },
  {
    id: 'builtin-copy-edit',
    command: '/copy-edit',
    title: 'Corrección de estilo',
    category: 'Destacadas',
    description: 'Mejora redacción, claridad, gramática y tono profesional.',
    prompt:
      'Realiza una corrección profesional de estilo (copy-edit) sobre el documento o la parte indicada: mejora claridad, fluidez, ortografía y tono ejecutivo sin alterar el significado original. Si modificas texto en Word, hazlo de forma precisa para revisarlo con Control de cambios.',
    builtin: true,
    featured: true,
    featuredHosts: ['Word'],
  },
  {
    id: 'builtin-summarize-contract',
    command: '/summarize-contract',
    title: 'Resumir contrato / informe',
    category: 'Destacadas',
    description: 'Extrae partes, obligaciones, plazos, cifras clave y riesgos.',
    prompt:
      'Lee el documento abierto y elabora un resumen ejecutivo estructurado con: objeto del documento, partes involucradas, obligaciones principales, fechas/plazos clave, condiciones económicas y riesgos o cláusulas críticas.',
    builtin: true,
    featured: true,
    featuredHosts: ['Word'],
  },
  {
    id: 'builtin-flag-issues',
    command: '/flag-issues',
    title: 'Detectar problemas y riesgos',
    category: 'Destacadas',
    description: 'Señala contradicciones, lagunas de datos y riesgos.',
    prompt:
      'Analiza críticamente el documento abierto (y los archivos de contexto si los hay) para señalar cualquier inconsistencia, contradicción numérica, información faltante, ambigüedad o riesgo técnico/legal, citando el Párrafo #N o rango exacto.',
    builtin: true,
    featured: true,
    featuredHosts: ['Word'],
  },
  {
    id: 'builtin-industry-overview',
    command: '/industry-overview',
    title: 'Análisis de sector / memoria',
    category: 'Destacadas',
    description: 'Estructura una síntesis técnica o de mercado con tabla resumen.',
    prompt:
      'A partir del contenido del documento abierto y los archivos adjuntos, redacta una síntesis ejecutiva estructurada (contexto, tendencias clave, comparativa en tabla y recomendaciones accionables) lista para incorporar con formato limpio.',
    builtin: true,
    featured: true,
    featuredHosts: ['Word'],
  },
  {
    id: 'builtin-storylining',
    command: '/storylining',
    title: 'Estructurar narrativa',
    category: 'Destacadas',
    description: 'Reorganiza el guion lógico y títulos para máxima claridad.',
    prompt:
      'Analiza el flujo narrativo del documento abierto y propón una estructura lógica optimizada (introducción, hilo argumental, títulos orientados a conclusiones y cierre ejecutivo). Si se solicita editar, reorganiza los encabezados y secciones en vivo.',
    builtin: true,
    featured: true,
    featuredHosts: ['Word', 'PowerPoint'],
  },

  // ===========================================================================
  // DESTACADAS EXCEL (visibles al iniciar en Microsoft Excel — Finanzas y Análisis)
  // ===========================================================================
  {
    id: 'builtin-format-pnl',
    command: '/format-pnl',
    title: 'Formatear P&L / tabla financiera',
    category: 'Hojas de cálculo',
    description: 'Convierte un export crudo en un P&L ejecutivo con fórmulas, colores y bordes.',
    prompt:
      'Inspecciona la hoja activa de Excel y formatea el P&L o tabla financiera con estándar profesional: encabezados limpios con relleno corporativo, entradas manuales en azul (#0000FF), fórmulas dinámicas en negro (#000000) y enlaces a otras hojas en verde (#008000), filas de subtotales/EBITDA/totales en negrita con bordes superior fino e inferior doble, formatos de moneda/porcentaje homogéneos, ajuste automático de columnas y verificación de que todos los totales usan fórmulas reales (nunca valores estáticos).',
    builtin: true,
    featured: true,
    featuredHosts: ['Excel'],
  },
  {
    id: 'builtin-excel-charts',
    command: '/excel-charts',
    title: 'Crear gráficos ejecutivos',
    category: 'Hojas de cálculo',
    description: 'Genera gráficos limpios en Excel a partir de los datos o rango seleccionado.',
    prompt:
      'Analiza los datos de la hoja activa (o el rango seleccionado en @Selección), selecciona el tipo de gráfico más efectivo para contar la historia (barras agrupadas, líneas de tendencia, cascada o comparativa) y créalo en vivo en Excel con título orientado a conclusiones, ejes claros, formato numérico limpio y buena ubicación sin tapar las tablas de datos.',
    builtin: true,
    featured: true,
    featuredHosts: ['Excel'],
  },
  {
    id: 'builtin-variance-commentary',
    command: '/variance-commentary',
    title: 'Variación Presupuesto vs Real',
    category: 'Hojas de cálculo',
    description: 'Calcula desviaciones ($ y %), detecta impacto en EBITDA y redacta comentario.',
    prompt:
      'Analiza las columnas de Presupuesto (Budget) frente a Real (Actual) en la hoja activa: añade o verifica columnas de Variación absoluta y Variación % mediante fórmulas dinámicas reales, aplica formato condicional para destacar desviaciones favorables/desfavorables, identifica qué partidas explican la desviación de ingresos/EBITDA citando cada celda (Hoja!C12) y redacta un comentario ejecutivo claro (y opcionalmente insértalo en una zona de notas de la hoja).',
    builtin: true,
    featured: true,
    featuredHosts: ['Excel'],
  },
  {
    id: 'builtin-audit-ledger',
    command: '/audit-ledger',
    title: 'Auditar libro mayor y errores',
    category: 'Hojas de cálculo',
    description: 'Detecta #REF!/#DIV/0!, duplicados, hardcodes ocultos y crea Trial Balance.',
    prompt:
      'Realiza una auditoría integral del libro abierto de Excel: (1) localiza errores de fórmula (#REF!, #DIV/0!, #VALUE!, #NAME?, #N/A), sobrescrituras manuales dentro de filas con fórmulas, referencias rotas y registros duplicados o descuadrados en el libro mayor; (2) clasifica cada hallazgo por severidad citando su celda exacta (Hoja!A1); (3) si es un General Ledger crudo, ofrece limpiarlo y generar una pestaña de Balance de Sumas y Saldos (Trial Balance) con fórmulas SUMIFS dinámicas y comprobación de cuadre Debe = Haber.',
    builtin: true,
    featured: true,
    featuredHosts: ['Excel'],
  },
  {
    id: 'builtin-three-statement',
    command: '/three-statement',
    title: 'Estados financieros (3-Statement)',
    category: 'Hojas de cálculo',
    description: 'Construye P&L, Balance y Cash Flow enlazados con controles de cuadre.',
    prompt:
      'A partir del Trial Balance o datos base del libro abierto, construye o enlaza los tres estados financieros (Cuenta de Resultados / P&L, Balance de Situación y Estado de Flujos de Efectivo) en pestañas o bloques limpios usando exclusivamente fórmulas dinámicas entre sí, e incluye una sección visible de "Checks / Controles de cuadre" (Activo = Pasivo + Patrimonio, cuadre de Caja Final con Balance, cuadre de Resultado Neto) con formato condicional verde OK / rojo ERROR.',
    builtin: true,
    featured: true,
    featuredHosts: ['Excel'],
  },
  {
    id: 'builtin-cashflow-13w',
    command: '/cashflow-13w',
    title: 'Previsión de caja 13 semanas',
    category: 'Hojas de cálculo',
    description: 'Construye Cash Flow semanal a 13 semanas con alertas de déficit de liquidez.',
    prompt:
      'Construye o actualiza una previsión de tesorería semanal a 13 semanas en Excel: saldo inicial de caja, entradas operativas (cobros), salidas operativas (nóminas, proveedores, impuestos, OPEX, CapEx/financiación), flujo neto semanal y saldo final enlazado semana a semana mediante fórmulas reales. Añade fila de saldo mínimo objetivo, alerta automática con formato condicional en rojo en cualquier semana con déficit o caída bajo el umbral de liquidez y resumen ejecutivo de la semana crítica.',
    builtin: true,
    featured: true,
    featuredHosts: ['Excel'],
  },
  {
    id: 'builtin-opex-review',
    command: '/opex-review',
    title: 'Revisión de OPEX',
    category: 'Hojas de cálculo',
    description: 'Analiza gastos operativos, drivers de coste, picos anómalos y ahorros.',
    prompt:
      'Analiza el detalle de gastos operativos (OPEX) en la hoja activa: agrupa por categoría/departamento, calcula peso sobre total y variación mensual/interanual con fórmulas reales, señala los principales drivers de crecimiento y picos anómalos citando las celdas exactas (Hoja!D15), y propone oportunidades concretas de optimización.',
    builtin: true,
  },
  {
    id: 'builtin-explain-formulas',
    command: '/explain-formulas',
    title: 'Explicar fórmulas y dependencias',
    category: 'Hojas de cálculo',
    description: 'Desglosa fórmulas complejas y traza cómo fluyen los cálculos entre hojas.',
    prompt:
      'Inspecciona las celdas seleccionadas (@Selección) o la hoja activa de Excel, traduce las fórmulas complejas a lenguaje claro paso a paso, traza de qué hojas y supuestos depende cada número citando cada celda clicable (Hoja!C42) y señala si existe alguna simplificación o riesgo oculto.',
    builtin: true,
  },

  // ===========================================================================
  // DESTACADAS OUTLOOK (visibles al iniciar en Microsoft Outlook)
  // ===========================================================================
  {
    id: 'builtin-draft-reply',
    command: '/draft-reply',
    title: 'Redactar respuesta inteligente',
    category: 'Outlook y correo',
    description: 'Lee el hilo actual (y tus Word/Excel abiertos) y prepara una respuesta lista.',
    prompt:
      'Lee el correo o hilo activo en Outlook (`read_email`) y, si hay contexto relevante en archivos Word/Excel abiertos o adjuntos, redacta una respuesta profesional, clara y bien fundamentada. Si el usuario está redactando o lo confirma, insértala con `draft_email_reply`.',
    builtin: true,
    featured: true,
    featuredHosts: ['Outlook'],
  },
  {
    id: 'builtin-summarize-thread',
    command: '/summarize-thread',
    title: 'Resumir hilo de correos',
    category: 'Outlook y correo',
    description: 'Sintetiza hilos largos en cronología, decisiones clave y puntos abiertos.',
    prompt:
      'Lee el hilo completo del correo abierto (`read_email`) y elabora un resumen ejecutivo estructurado: tema principal, participantes clave, decisiones ya acordadas, temas pendientes y próximos pasos.',
    builtin: true,
    featured: true,
    featuredHosts: ['Outlook'],
  },
  {
    id: 'builtin-extract-tasks',
    command: '/extract-tasks',
    title: 'Extraer tareas y plazos',
    category: 'Outlook y correo',
    description: 'Identifica responsables, entregables y fechas límite del correo/reunión.',
    prompt:
      'Analiza el correo o invitación abierta (`read_email`) y extrae todas las tareas implícitas o explícitas en una tabla limpia (Acción, Responsable, Fecha límite, Prioridad), lista para pasar a Word o Excel si se solicita.',
    builtin: true,
    featured: true,
    featuredHosts: ['Outlook'],
  },
  {
    id: 'builtin-meeting-brief',
    command: '/meeting-brief',
    title: 'Briefing y agenda de reunión',
    category: 'Outlook y correo',
    description: 'Prepara agenda, preguntas clave y contexto previo a partir de la invitación.',
    prompt:
      'Lee la invitación o hilo de reunión en Outlook (`read_email`) junto con cualquier documento relacionado abierto/adjunto y prepara un briefing ejecutivo: objetivo de la reunión, asistentes, agenda sugerida y preguntas clave.',
    builtin: true,
    featured: true,
    featuredHosts: ['Outlook'],
  },
  {
    id: 'builtin-polish-email',
    command: '/polish-email',
    title: 'Pulir borrador de correo',
    category: 'Outlook y correo',
    description: 'Mejora tono, concisión, claridad y estructura del correo que redactas.',
    prompt:
      'Lee el borrador o texto seleccionado en Outlook (`read_email`), mejóralo en claridad, tono profesional y concisión sin cambiar la intención original, y propón asunto optimizado y versión lista para insertar con `draft_email_reply`.',
    builtin: true,
    featured: true,
    featuredHosts: ['Outlook'],
  },

  // ===========================================================================
  // REVISIÓN Y COAUTORÍA (Anthropic official + Office Live)
  // ===========================================================================
  {
    id: 'builtin-work-comments',
    command: '/work-comments',
    title: 'Resolver comentarios y cambios',
    category: 'Documentos',
    description: 'Lee comentarios abiertos y Track Changes, propone/aplica soluciones.',
    prompt:
      'Lee todos los comentarios abiertos (`read_comments`) y el control de cambios (`read_tracked_changes`) del documento actual. Resume cada observación citando su Párrafo #N, prioriza los cambios de terceros críticos y propón o aplica las correcciones solicitadas.',
    builtin: true,
  },
  {
    id: 'builtin-doc-coauthoring',
    command: '/doc-coauthoring',
    title: 'Coautoría estructurada',
    category: 'Documentos',
    description: 'Flujo guiado de redacción de especificaciones, propuestas y memorias.',
    prompt:
      'Aplica un flujo de coautoría estructurada: (1) confirma audiencia, objetivo y restricciones; (2) propone esquema por secciones; (3) redacta o refina sección por sección preservando estilos y verificando consistencia con el documento.',
    builtin: true,
  },
  {
    id: 'builtin-internal-comms',
    command: '/internal-comms',
    title: 'Comunicaciones internas',
    category: 'Comunicación',
    description: 'Redacta informes de estado, boletines, FAQs y comunicados internos.',
    prompt:
      'Redacta o adapta el documento en formato de comunicación interna corporativa (informe de estado, boletín de equipo, FAQ o comunicado directivo), priorizando claridad ejecutiva, hitos, bloqueos y próximos pasos.',
    builtin: true,
  },

  // ===========================================================================
  // LEGAL Y CONTRATOS (claude-office-skills/skills)
  // ===========================================================================
  {
    id: 'builtin-contract-review',
    command: '/contract-review',
    title: 'Revisión de contratos',
    category: 'Legal y contratos',
    description: 'Analiza cláusulas de riesgo, responsabilidad, vigencia y redlines.',
    prompt:
      'Realiza una revisión legal-contractual detallada del documento: identifica cláusulas desfavorables (limitación de responsabilidad, penalizaciones, propiedad intelectual, rescisión, renovación automática y jurisdicción), clasifica cada riesgo (Alto/Medio/Bajo) citando su Párrafo #N y sugiere redacción alternativa.',
    builtin: true,
  },
  {
    id: 'builtin-nda-generator',
    command: '/nda-generator',
    title: 'Generar acuerdo NDA',
    category: 'Legal y contratos',
    description: 'Redacta un acuerdo de confidencialidad (unilateral o mutuo).',
    prompt:
      'Genera un borrador estructurado de Acuerdo de Confidencialidad (NDA) con definiciones claras de información confidencial, exclusiones estándar, obligaciones de custodia, plazo, devolución y jurisdicción, listo para insertar con formato profesional en Word.',
    builtin: true,
  },
  {
    id: 'builtin-contract-template',
    command: '/contract-template',
    title: 'Plantilla de contrato',
    category: 'Legal y contratos',
    description: 'Crea plantillas contractuales modulares con campos editables.',
    prompt:
      'Estructura una plantilla profesional de contrato con cláusulas numeradas, marcadores claros entre corchetes `[CAMPO]` para personalizar datos de las partes y bloque de firmas listo para usar en Word.',
    builtin: true,
  },
  {
    id: 'builtin-offer-letter',
    command: '/offer-letter',
    title: 'Carta de oferta laboral',
    category: 'Legal y contratos',
    description: 'Redacta cartas de oferta con compensación, puesto y condiciones.',
    prompt:
      'Redacta una carta de oferta laboral formal y clara incluyendo puesto, fecha de incorporación, compensación, beneficios, modalidad de trabajo, periodo de prueba y fecha límite de aceptación.',
    builtin: true,
  },
  {
    id: 'builtin-job-description',
    command: '/job-description',
    title: 'Descripción de puesto',
    category: 'Legal y contratos',
    description: 'Crea descripciones de rol con responsabilidades y requisitos.',
    prompt:
      'Redacta una descripción de puesto bien estructurada: resumen del rol, responsabilidades clave, requisitos imprescindibles y deseables, competencias y propuesta de valor del equipo.',
    builtin: true,
  },

  // ===========================================================================
  // RRHH Y CARRERA
  // ===========================================================================
  {
    id: 'builtin-resume-tailor',
    command: '/resume-tailor',
    title: 'Adaptar currículum',
    category: 'RRHH y carrera',
    description: 'Optimiza un CV para una vacante concreta con logros medibles y ATS.',
    prompt:
      'Adapta el currículum abierto a la oferta o perfil indicado: alinea palabras clave ATS, reescribe logros con verbos de acción y métricas concretas, y mantén un diseño limpio y conciso.',
    builtin: true,
  },
  {
    id: 'builtin-cover-letter',
    command: '/cover-letter',
    title: 'Carta de presentación',
    category: 'RRHH y carrera',
    description: 'Redacta una carta persuasiva conectando experiencia y vacante.',
    prompt:
      'Redacta una carta de presentación concisa y personalizada que conecte los logros más relevantes del perfil con las necesidades del puesto, evitando clichés genéricos.',
    builtin: true,
  },
  {
    id: 'builtin-cv-builder',
    command: '/cv-builder',
    title: 'Constructor de CV',
    category: 'RRHH y carrera',
    description: 'Estructura un currículum completo desde cero con formato limpio.',
    prompt:
      'Organiza y maqueta un currículum profesional con jerarquía visual clara: encabezado, perfil ejecutivo, experiencia cuantificada, formación, competencias técnicas e idiomas.',
    builtin: true,
  },
  {
    id: 'builtin-applicant-screening',
    command: '/applicant-screening',
    title: 'Criba de candidatos',
    category: 'RRHH y carrera',
    description: 'Evalúa candidatos frente a requisitos en una matriz objetiva.',
    prompt:
      'Evalúa los perfiles o CVs adjuntos frente a los criterios del puesto generando una tabla comparativa objetiva (cumplimiento de requisitos, fortalezas, alertas y preguntas recomendadas para entrevista).',
    builtin: true,
  },

  // ===========================================================================
  // FINANZAS E INVERSIÓN
  // ===========================================================================
  {
    id: 'builtin-invoice-generator',
    command: '/invoice-generator',
    title: 'Generar factura',
    category: 'Finanzas',
    description: 'Crea facturas estructuradas con conceptos, impuestos y totales.',
    prompt:
      'Genera una factura profesional en el documento/hoja activa con datos fiscales, número y fecha de factura, tabla de conceptos, subtotales, IVA/impuestos (con fórmulas reales en Excel) y condiciones de pago.',
    builtin: true,
  },
  {
    id: 'builtin-expense-report',
    command: '/expense-report',
    title: 'Informe de gastos',
    category: 'Finanzas',
    description: 'Clasifica gastos por categoría, totales, desviaciones y resumen.',
    prompt:
      'Estructura un informe de gastos categorizado (viajes, dietas, software, proveedores) con subtotales, totales con fórmulas dinámicas en Excel o tabla resumen en Word y detección de anomalías.',
    builtin: true,
  },
  {
    id: 'builtin-expense-tracker',
    command: '/expense-tracker',
    title: 'Control de gastos',
    category: 'Finanzas',
    description: 'Diseña una hoja de seguimiento mensual de gastos y presupuesto.',
    prompt:
      'Crea o actualiza un registro de control de gastos con columnas de fecha, categoría, concepto, importe, presupuesto asignado y fórmulas de desviación mensual.',
    builtin: true,
  },
  {
    id: 'builtin-invoice-organizer',
    command: '/invoice-organizer',
    title: 'Organizar facturas',
    category: 'Finanzas',
    description: 'Consolida facturas adjuntas en un registro ordenado por proveedor y fecha.',
    prompt:
      'Extrae los datos clave de las facturas adjuntas o abiertas (emisor, número, fecha, base imponible, IVA, total, estado) y organízalos en una tabla estructurada ordenada cronológicamente.',
    builtin: true,
  },
  {
    id: 'builtin-invoice-template',
    command: '/invoice-template',
    title: 'Plantilla de factura',
    category: 'Finanzas',
    description: 'Prepara una plantilla reutilizable de facturación con cálculos automáticos.',
    prompt:
      'Crea una plantilla reutilizable de factura con campos editables para emisor/cliente, numeración automática y fórmulas de subtotal, impuestos y total.',
    builtin: true,
  },
  {
    id: 'builtin-stock-analysis',
    command: '/stock-analysis',
    title: 'Análisis bursátil',
    category: 'Finanzas',
    description: 'Estructura análisis fundamental, múltiplos, riesgos y tesis de inversión.',
    prompt:
      'Realiza un análisis estructurado de la compañía/acción indicada: modelo de negocio, métricas fundamentales, múltiplos comparables, catalizadores, riesgos y resumen en tabla.',
    builtin: true,
  },
  {
    id: 'builtin-dcf-valuation',
    command: '/dcf-valuation',
    title: 'Valoración DCF',
    category: 'Finanzas',
    description: 'Construye modelo de flujos descontados (FCF, WACC, valor terminal).',
    prompt:
      'Construye o audita un modelo de valoración DCF con supuestos claros (crecimiento, margen EBITDA, CapEx, WACC, crecimiento perpetuo), flujos proyectados con fórmulas reales en Excel y tabla de sensibilidad.',
    builtin: true,
  },
  {
    id: 'builtin-financial-modeling',
    command: '/financial-modeling',
    title: 'Modelado financiero',
    category: 'Finanzas',
    description: 'Crea modelos de 3 estados financieros (P&L, Balance, Cash Flow).',
    prompt:
      'Diseña o revisa un modelo financiero integrado (Cuenta de Resultados, Balance y Flujo de Caja) separando claramente supuestos (entradas), fórmulas dinámicas y comprobaciones de cuadre sin errores de referencia.',
    builtin: true,
  },
  {
    id: 'builtin-company-research',
    command: '/company-research',
    title: 'Due diligence de empresa',
    category: 'Finanzas',
    description: 'Investiga perfil corporativo, productos, finanzas y posicionamiento.',
    prompt:
      'Elabora una ficha completa de investigación corporativa a partir de los documentos abiertos/adjuntos: visión general, propuesta de valor, líneas de ingresos, posicionamiento competitivo y riesgos.',
    builtin: true,
  },
  {
    id: 'builtin-investment-memo',
    command: '/investment-memo',
    title: 'Memo de inversión',
    category: 'Finanzas',
    description: 'Redacta un memorando de inversión ejecutivo para comité.',
    prompt:
      'Redacta un Investment Memo profesional: tesis de inversión, tamaño de mercado, ventajas competitivas, resumen financiero, valoración, riesgos clave con mitigantes y recomendación final.',
    builtin: true,
  },
  {
    id: 'builtin-crypto-report',
    command: '/crypto-report',
    title: 'Informe cripto / Web3',
    category: 'Finanzas',
    description: 'Analiza tokenomics, métricas on-chain, adopción y riesgos.',
    prompt:
      'Elabora un informe estructurado del activo o protocolo cripto indicado: arquitectura, tokenomics (oferta, emisión, utilidad), métricas de adopción, competencia y matriz de riesgos.',
    builtin: true,
  },
  {
    id: 'builtin-saas-metrics',
    command: '/saas-metrics',
    title: 'Métricas SaaS',
    category: 'Finanzas',
    description: 'Calcula MRR, ARR, Churn, NRR, CAC, LTV y Rule of 40.',
    prompt:
      'Calcula y analiza las métricas SaaS clave (MRR, ARR, crecimiento neto, Churn, NRR, CAC, LTV, Payback y Rule of 40) con fórmulas reales en Excel o tabla de KPIs ejecutiva en Word.',
    builtin: true,
  },

  // ===========================================================================
  // VENTAS Y MARKETING
  // ===========================================================================
  {
    id: 'builtin-proposal-writer',
    command: '/proposal-writer',
    title: 'Redactor de propuestas',
    category: 'Ventas y marketing',
    description: 'Redacta propuestas comerciales con alcance, cronograma y presupuesto.',
    prompt:
      'Redacta una propuesta comercial persuasiva: diagnóstico del problema del cliente, solución propuesta, entregables, cronograma en tabla, inversión/presupuesto y próximos pasos.',
    builtin: true,
  },
  {
    id: 'builtin-lead-research',
    command: '/lead-research',
    title: 'Investigación de leads',
    category: 'Ventas y marketing',
    description: 'Perfila cuentas objetivo, decisores, puntos de dolor y ganchos.',
    prompt:
      'Analiza las cuentas o prospectos indicados y construye fichas de prospección con perfil de empresa, posibles necesidades prioritarias, decisores clave y ángulos de contacto personalizados.',
    builtin: true,
  },
  {
    id: 'builtin-lead-qualification',
    command: '/lead-qualification',
    title: 'Cualificación de leads',
    category: 'Ventas y marketing',
    description: 'Aplica marcos BANT/MEDDIC para priorizar oportunidades.',
    prompt:
      'Cualifica las oportunidades comerciales del documento/hoja utilizando criterios BANT o MEDDIC, asignando puntuación, brechas de información y siguiente acción recomendada.',
    builtin: true,
  },
  {
    id: 'builtin-content-writer',
    command: '/content-writer',
    title: 'Redactor de contenido',
    category: 'Ventas y marketing',
    description: 'Redacta artículos, whitepapers y piezas editoriales con gancho.',
    prompt:
      'Redacta o reescribe el contenido con estructura editorial atractiva: titular claro, introducción con gancho, subtítulos escaneables, ejemplos concretos y llamada a la acción coherente con el público objetivo.',
    builtin: true,
  },
  {
    id: 'builtin-brand-guidelines',
    command: '/brand-guidelines',
    title: 'Guía de marca y tono',
    category: 'Ventas y marketing',
    description: 'Audita o define tono de voz, terminología y consistencia visual.',
    prompt:
      'Audita el documento frente a las guías de marca adjuntas (o redacta una guía de marca): verifica consistencia de tono, terminología corporativa, tipografía, jerarquía y paleta de colores.',
    builtin: true,
  },
  {
    id: 'builtin-seo-optimizer',
    command: '/seo-optimizer',
    title: 'Optimización SEO',
    category: 'Ventas y marketing',
    description: 'Mejora encabezados H1–H3, palabras clave, meta descripción y legibilidad.',
    prompt:
      'Optimiza el contenido del documento para SEO sin perder naturalidad: revisa jerarquía de títulos, intención de búsqueda, densidad semántica de palabras clave, meta título/descripción y estructura escaneable.',
    builtin: true,
  },

  // ===========================================================================
  // INVESTIGACIÓN Y BÚSQUEDA
  // ===========================================================================
  {
    id: 'builtin-deep-research',
    command: '/deep-research',
    title: 'Investigación profunda',
    category: 'Investigación',
    description: 'Síntesis multiángulo cruzando fuentes, evidencias y conclusiones.',
    prompt:
      'Realiza una síntesis de investigación profunda combinando el documento abierto y todos los archivos adjuntos: organiza evidencias por tema, contrasta perspectivas, identifica vacíos y ofrece conclusiones respaldadas por fuentes.',
    builtin: true,
  },
  {
    id: 'builtin-web-search',
    command: '/web-search',
    title: 'Búsqueda y verificación',
    category: 'Investigación',
    description: 'Contrasta datos, fuentes y preguntas de investigación estructuradas.',
    prompt:
      'Identifica los datos o afirmaciones que requieren verificación en el documento, estructura consultas precisas de verificación y sintetiza los resultados indicando fuentes y fecha.',
    builtin: true,
  },
  {
    id: 'builtin-academic-search',
    command: '/academic-search',
    title: 'Revisión académica y citas',
    category: 'Investigación',
    description: 'Revisa rigor científico, estado del arte y formato de citas (APA/IEEE).',
    prompt:
      'Evalúa o redacta con rigor académico: estructura estado del arte, metodología y discusión, verifica consistencia entre citas en texto y referencias bibliográficas (APA 7 / IEEE / Zotero) y señala afirmaciones sin respaldo.',
    builtin: true,
  },
  {
    id: 'builtin-competitive-analysis',
    command: '/competitive-analysis',
    title: 'Análisis competitivo',
    category: 'Investigación',
    description: 'Crea matrices comparativas de competidores, precios y diferenciales.',
    prompt:
      'Construye un análisis competitivo riguroso con tabla comparativa (propuesta de valor, funcionalidades, precios, fortalezas, debilidades) y recomendaciones estratégicas de diferenciación.',
    builtin: true,
  },
  {
    id: 'builtin-news-monitor',
    command: '/news-monitor',
    title: 'Resumen de actualidad',
    category: 'Investigación',
    description: 'Sintetiza boletines o fuentes de noticias por impacto y relevancia.',
    prompt:
      'Sintetiza las noticias o fuentes aportadas en un briefing ejecutivo agrupado por tema, destacando implicaciones prácticas y acciones recomendadas.',
    builtin: true,
  },

  // ===========================================================================
  // VISUALIZACIÓN Y DISEÑO
  // ===========================================================================
  {
    id: 'builtin-image-generation',
    command: '/image-generation',
    title: 'Especificación de imágenes',
    category: 'Visualización',
    description: 'Diseña briefs visuales y pies de figura para ilustrar el documento.',
    prompt:
      'Analiza dónde el documento se beneficiaría de recursos visuales y redacta especificaciones precisas de imagen (estilo, composición, paleta, texto alternativo y pie de figura), o inserta las imágenes adjuntas en el punto óptimo.',
    builtin: true,
  },
  {
    id: 'builtin-diagram-creator',
    command: '/diagram-creator',
    title: 'Creador de diagramas',
    category: 'Visualización',
    description: 'Diseña flujos, arquitecturas y procesos estructurados (Mermaid/tablas).',
    prompt:
      'Transforma procesos, arquitecturas o relaciones del documento en un diagrama limpio y claro (código Mermaid o estructura visual/tabla de etapas) listo para documentar.',
    builtin: true,
  },
  {
    id: 'builtin-chart-designer',
    command: '/chart-designer',
    title: 'Diseñador de gráficos',
    category: 'Visualización',
    description: 'Elige el tipo de gráfico óptimo y crea/mejora gráficos en Excel.',
    prompt:
      'Analiza los datos numéricos seleccionados o abiertos, elige el tipo de gráfico más claro (barras, líneas, cascada, dispersión) y créalo o configúralo en Excel con títulos, ejes, unidades y leyenda limpios.',
    builtin: true,
  },
  {
    id: 'builtin-infographic',
    command: '/infographic',
    title: 'Guion de infografía',
    category: 'Visualización',
    description: 'Convierte texto denso en bloques visuales, cifras clave y microcopy.',
    prompt:
      'Destila el contenido en un guion de infografía de alto impacto: titular principal, 3–5 bloques visuales con cifras destacadas, microcopy conciso y llamada final.',
    builtin: true,
  },
  {
    id: 'builtin-ppt-visual',
    command: '/ppt-visual',
    title: 'Diseño visual de slides',
    category: 'Visualización',
    description: 'Mejora jerarquía visual, densidad de texto y maquetación de diapositivas.',
    prompt:
      'Audita o rediseña las diapositivas abiertas para mejorar legibilidad y estética: reduce bloques de texto, unifica jerarquía tipográfica, equilibra márgenes y propone layouts visuales claros.',
    builtin: true,
    featuredHosts: ['PowerPoint'],
  },

  // ===========================================================================
  // COMUNICACIÓN
  // ===========================================================================
  {
    id: 'builtin-email-drafter',
    command: '/email-drafter',
    title: 'Redactor de correos',
    category: 'Comunicación',
    description: 'Redacta correos claros, diplomáticos y orientados a acción.',
    prompt:
      'Redacta un correo electrónico profesional basado en el documento o contexto: asunto claro y directo, apertura concisa, puntos clave escaneables y petición/próximo paso explícito.',
    builtin: true,
  },
  {
    id: 'builtin-email-classifier',
    command: '/email-classifier',
    title: 'Clasificador de mensajes',
    category: 'Comunicación',
    description: 'Categoriza hilos o solicitudes por urgencia, tema y responsable.',
    prompt:
      'Clasifica los mensajes o comunicaciones del documento/hoja por categoría, urgencia (Alta/Media/Baja), acción requerida y sugerencia de respuesta.',
    builtin: true,
  },
  {
    id: 'builtin-suspicious-email',
    command: '/suspicious-email',
    title: 'Analizar correo sospechoso',
    category: 'Comunicación',
    description: 'Detecta señales de phishing, suplantación e ingeniería social.',
    prompt:
      'Evalúa el correo abierto en Outlook (`read_email`) o el mensaje pegado para detectar indicadores de phishing, suplantación de remitente, enlaces engañosos o urgencia artificial, indicando nivel de riesgo y recomendación.',
    builtin: true,
    featuredHosts: ['Outlook'],
  },
  {
    id: 'builtin-meeting-notes',
    command: '/meeting-notes',
    title: 'Actas de reunión',
    category: 'Comunicación',
    description: 'Transforma notas o transcripciones en acta con decisiones y tareas.',
    prompt:
      'Convierte las notas o transcripción en un acta de reunión estructurada en Word: asistentes/contexto, resumen de temas, decisiones acordadas y tabla de tareas (Acción, Responsable, Fecha límite).',
    builtin: true,
  },
  {
    id: 'builtin-weekly-report',
    command: '/weekly-report',
    title: 'Informe semanal',
    category: 'Comunicación',
    description: 'Resume logros de la semana, métricas, bloqueos y plan siguiente.',
    prompt:
      'Genera un informe semanal ejecutivo estructurado en 4 bloques claros: Logros completados, Métricas/KPIs clave, Riesgos o bloqueos actuales y Prioridades para la próxima semana.',
    builtin: true,
  },

  // ===========================================================================
  // PDF Y EXTRACCIÓN
  // ===========================================================================
  {
    id: 'builtin-chat-with-pdf',
    command: '/chat-with-pdf',
    title: 'Consultar PDF adjunto',
    category: 'PDF y extracción',
    description: 'Responde preguntas precisas citando páginas y secciones de PDFs.',
    prompt:
      'Lee los archivos PDF adjuntos con `read_file` y responde con precisión a la consulta citando las secciones o páginas exactas donde aparece cada dato.',
    builtin: true,
  },
  {
    id: 'builtin-pdf-extraction',
    command: '/pdf-extraction',
    title: 'Extraer datos de PDF',
    category: 'PDF y extracción',
    description: 'Extrae texto estructurado, cifras y tablas de un PDF a Word/Excel.',
    prompt:
      'Extrae de forma estructurada el texto, entidades clave y tablas de los PDFs adjuntos y vuélcalos con formato limpio en el documento abierto de Word o libro de Excel.',
    builtin: true,
  },
  {
    id: 'builtin-pdf-converter',
    command: '/pdf-converter',
    title: 'Convertir contenido PDF',
    category: 'PDF y extracción',
    description: 'Reconstruye el contenido de un PDF en formato editable de Office.',
    prompt:
      'Reconstruye el contenido del PDF adjunto en formato nativo editable (títulos, párrafos y tablas) dentro del documento activo preservando su estructura lógica.',
    builtin: true,
  },
  {
    id: 'builtin-pdf-ocr',
    command: '/pdf-ocr',
    title: 'Transcribir PDF escaneado',
    category: 'PDF y extracción',
    description: 'Lee páginas escaneadas o imágenes de documentos y corrige texto.',
    prompt:
      'Inspecciona visualmente las páginas escaneadas o imágenes adjuntas, transcribe su texto fielmente corrigiendo saltos de línea y errores de escaneo, e insértalo estructurado en el documento.',
    builtin: true,
  },
  {
    id: 'builtin-pdf-merge-split',
    command: '/pdf-merge-split',
    title: 'Consolidar / dividir PDFs',
    category: 'PDF y extracción',
    description: 'Planifica y sintetiza la unión o separación de secciones de PDFs.',
    prompt:
      'Analiza la estructura de páginas/secciones de los PDFs adjuntos para consolidar su contenido en un único documento estructurado o separar las secciones solicitadas.',
    builtin: true,
  },
  {
    id: 'builtin-pdf-form-filler',
    command: '/pdf-form-filler',
    title: 'Rellenar formulario',
    category: 'PDF y extracción',
    description: 'Mapea datos del documento/Excel a los campos de un formulario PDF.',
    prompt:
      'Identifica todos los campos del formulario adjunto, crúzalos con los datos del documento/hoja abiertos y prepara la tabla de mapeo exacta señalando cualquier dato faltante.',
    builtin: true,
  },
  {
    id: 'builtin-pdf-compress',
    command: '/pdf-compress',
    title: 'Optimizar peso de documento',
    category: 'PDF y extracción',
    description: 'Audita imágenes pesadas y elementos que inflan el tamaño al exportar.',
    prompt:
      'Revisa el documento o PDF adjunto para identificar elementos que aumentan el tamaño del archivo (imágenes sin comprimir, tablas redundantes) y recomienda cómo optimizarlo antes de exportar.',
    builtin: true,
  },
  {
    id: 'builtin-pdf-watermark',
    command: '/pdf-watermark',
    title: 'Cabeceras y marcas de estado',
    category: 'PDF y extracción',
    description: 'Añade avisos de BORRADOR / CONFIDENCIAL en encabezados o pies.',
    prompt:
      'Configura etiquetas claras de estado o confidencialidad (ej. BORRADOR, CONFIDENCIAL, USO INTERNO) en la portada, encabezados o pies del documento abierto.',
    builtin: true,
  },
  {
    id: 'builtin-pdf-to-docx',
    command: '/pdf-to-docx',
    title: 'Pasar PDF a Word',
    category: 'PDF y extracción',
    description: 'Limpia y maqueta contenido de PDF directamente en el Word abierto.',
    prompt:
      'Extrae el contenido del PDF adjunto y maquétalo limpiamente en el documento de Word abierto con estilos nativos de encabezado, listas y tablas sin cortes de línea rotos.',
    builtin: true,
  },
  {
    id: 'builtin-smart-ocr',
    command: '/smart-ocr',
    title: 'Lectura inteligente de capturas',
    category: 'PDF y extracción',
    description: 'Extrae tablas, recibos o texto desde imágenes y fotos adjuntas.',
    prompt:
      'Lee con precisión la imagen o captura adjunta, estructura los campos clave (o tabla completa si hay columnas/cifras) y verifica coherencia numérica antes de insertarlos en el archivo activo.',
    builtin: true,
  },

  // ===========================================================================
  // DOCUMENTOS (WORD)
  // ===========================================================================
  {
    id: 'builtin-docx-manipulation',
    command: '/docx-manipulation',
    title: 'Edición avanzada de Word',
    category: 'Documentos',
    description: 'Aplica estilos, tipografía, interlineado, tablas y maquetación precisa.',
    prompt:
      'Realiza las transformaciones estructurales y de formato solicitadas en Word usando `office-live-mcp` (`format_paragraph`, tablas, saltos de página, `execute_wordjs`), manteniendo consistencia visual y preservando los estilos de la plantilla.',
    builtin: true,
  },
  {
    id: 'builtin-doc-parser',
    command: '/doc-parser',
    title: 'Analizar estructura de documento',
    category: 'Documentos',
    description: 'Extrae índice, entidades, fechas, cifras y esquema completo.',
    prompt:
      'Inspecciona la estructura completa del documento abierto y devuelve su esquema jerárquico (secciones, tablas, cifras clave, fechas y entidades principales) citando cada Párrafo #N.',
    builtin: true,
  },
  {
    id: 'builtin-layout-analyzer',
    command: '/layout-analyzer',
    title: 'Auditar maquetación',
    category: 'Documentos',
    description: 'Detecta saltos huérfanos, estilos inconsistentes y tablas desalineadas.',
    prompt:
      'Audita la maquetación del documento abierto: detecta fuentes mezcladas, espaciados inconsistentes, títulos sueltos, párrafos demasiado densos y tablas desalineadas, y propón correcciones concretas.',
    builtin: true,
  },
  {
    id: 'builtin-data-extractor',
    command: '/data-extractor',
    title: 'Extractor de datos',
    category: 'Documentos',
    description: 'Extrae entidades, importes, fechas y pares clave-valor a tabla.',
    prompt:
      'Extrae sistemáticamente todos los datos estructurados del documento o adjuntos (nombres, fechas, importes, códigos, referencias) y preséntalos en una tabla limpia o rango de Excel.',
    builtin: true,
  },
  {
    id: 'builtin-table-extractor',
    command: '/table-extractor',
    title: 'Extractor de tablas',
    category: 'Documentos',
    description: 'Limpia y transfiere tablas entre documentos, PDFs y Excel.',
    prompt:
      'Localiza las tablas del documento o archivo adjunto, normaliza encabezados, unidades y formatos numéricos, y transfiérelas limpias al documento activo (Word o Excel).',
    builtin: true,
  },
  {
    id: 'builtin-file-organizer',
    command: '/file-organizer',
    title: 'Índice y organización documental',
    category: 'Documentos',
    description: 'Crea índices maestros y convenciones de nomenclatura para entregables.',
    prompt:
      'Analiza el conjunto de documentos abiertos y adjuntos para proponer una estructura de índice maestro, nomenclatura uniforme y lista de control de entregables.',
    builtin: true,
  },
  {
    id: 'builtin-changelog-generator',
    command: '/changelog-generator',
    title: 'Generador de registro de cambios',
    category: 'Documentos',
    description: 'Resume novedades y cambios por versión (Añadido, Cambiado, Corregido).',
    prompt:
      'Genera un registro de cambios (changelog) claro y profesional a partir de los cambios o notas del documento, agrupado en Añadido, Mejorado y Corregido.',
    builtin: true,
  },
  {
    id: 'builtin-report-generator',
    command: '/report-generator',
    title: 'Generador de informes',
    category: 'Documentos',
    description: 'Redacta un informe ejecutivo completo con portada, hallazgos y tablas.',
    prompt:
      'Construye un informe ejecutivo completo en el documento abierto combinando los datos disponibles (incluyendo Excel abierto o archivos adjuntos): resumen ejecutivo, análisis por secciones, tablas de soporte y recomendaciones.',
    builtin: true,
  },

  // ===========================================================================
  // HOJAS DE CÁLCULO (EXCEL)
  // ===========================================================================
  {
    id: 'builtin-xlsx-manipulation',
    command: '/xlsx-manipulation',
    title: 'Edición avanzada de Excel',
    category: 'Hojas de cálculo',
    description: 'Crea hojas, fórmulas reales, formato condicional y validación.',
    prompt:
      'Manipula el libro abierto de Excel con precisión: usa siempre fórmulas reales dinámicas (nunca resultados pegados como texto), aplica formato numérico/moneda, bordes limpios, ajuste de ancho de columnas y verifica que no haya errores `#REF!`/`#VALUE!`/`#NAME?`.',
    builtin: true,
  },
  {
    id: 'builtin-excel-automation',
    command: '/excel-automation',
    title: 'Automatización en Excel',
    category: 'Hojas de cálculo',
    description: 'Limpia datos, crea fórmulas BUSCARX/SUMAR.SI.CONJUNTO y resúmenes.',
    prompt:
      'Automatiza el flujo de cálculo en la hoja activa de Excel: estandariza encabezados, elimina duplicados/errores, implementa fórmulas dinámicas (`SUMIFS`, `XLOOKUP`/`INDEX-MATCH`, `IFERROR`) y añade una zona de resumen.',
    builtin: true,
  },
  {
    id: 'builtin-data-analysis',
    command: '/data-analysis',
    title: 'Análisis de datos',
    category: 'Hojas de cálculo',
    description: 'Calcula estadísticas, tendencias, outliers e insights accionables.',
    prompt:
      'Analiza el rango o tabla de datos abiertos: calcula estadísticas descriptivas, tendencias, variaciones porcentuales y valores atípicos citando los rangos exactos (`Hoja!A1:D5`), y resume los hallazgos clave.',
    builtin: true,
  },
  {
    id: 'builtin-sheets-automation',
    command: '/sheets-automation',
    title: 'Tablas y dashboards',
    category: 'Hojas de cálculo',
    description: 'Diseña hojas resumen con KPIs, filtros y formato condicional.',
    prompt:
      'Organiza los datos de la hoja en un panel de control limpio con bloque superior de KPIs enlazados por fórmula, tabla de detalle formateada y reglas de formato condicional.',
    builtin: true,
  },

  // ===========================================================================
  // PRESENTACIONES (POWERPOINT)
  // ===========================================================================
  {
    id: 'builtin-pptx-manipulation',
    command: '/pptx-manipulation',
    title: 'Edición de PowerPoint',
    category: 'Presentaciones',
    description: 'Edita diapositivas, textos, tablas, gráficos y notas del orador.',
    prompt:
      'Inspecciona la presentación abierta y aplica las ediciones solicitadas en diapositivas, formas, tablas y notas del orador manteniendo la coherencia del diseño y verificando que no haya texto solapado.',
    builtin: true,
    featuredHosts: ['PowerPoint'],
  },
  {
    id: 'builtin-ai-slides',
    command: '/ai-slides',
    title: 'Crear presentación',
    category: 'Presentaciones',
    description: 'Diseña un deck completo slide por slide con narrativa ejecutiva.',
    prompt:
      'Diseña una presentación ejecutiva completa a partir del documento o tema indicado: para cada diapositiva define título orientado a mensaje, 3–4 puntos breves, elemento visual/gráfico sugerido y notas del orador.',
    builtin: true,
    featuredHosts: ['PowerPoint'],
  },
  {
    id: 'builtin-dev-slides',
    command: '/dev-slides',
    title: 'Presentación técnica',
    category: 'Presentaciones',
    description: 'Prepara decks de arquitectura, demos técnicas y roadmap.',
    prompt:
      'Estructura una presentación técnica clara para equipos de ingeniería o producto: contexto del problema, arquitectura, decisiones técnicas, métricas de rendimiento y roadmap.',
    builtin: true,
    featuredHosts: ['PowerPoint'],
  },
  {
    id: 'builtin-canva-style',
    command: '/canva-style',
    title: 'Estilo visual Canva',
    category: 'Presentaciones',
    description: 'Diseña slides modernas 16:9 con paleta coherente, tarjetas y jerarquía clara.',
    prompt:
      'Crea o rediseña las diapositivas con estilo visual tipo Canva: usa una paleta coherente de 2 colores + fondo limpio, tipografía clara (título grande y cuerpo conciso), mucho espacio en blanco y varía los layouts (portada impactante, 2 columnas, 3 tarjetas KPI, cita destacada, pasos numerados). Evita bloques largos de texto, añade notas del orador, revisa solapamientos con verify_slides y, si el usuario etiqueta @Canva, reutiliza sus diseños o activos.',
    builtin: true,
    featuredHosts: ['PowerPoint'],
  },
  {
    id: 'builtin-md-slides',
    command: '/md-slides',
    title: 'Markdown a diapositivas',
    category: 'Presentaciones',
    description: 'Convierte un documento o archivo .md en esquema de slides.',
    prompt:
      'Convierte el documento abierto o archivo Markdown adjunto en una secuencia clara de diapositivas (separadas por sección, síntesis de viñetas y sugerencias visuales).',
    builtin: true,
  },
  {
    id: 'builtin-html-slides',
    command: '/html-slides',
    title: 'Guion de slides interactivas',
    category: 'Presentaciones',
    description: 'Estructura una presentación ligera estilo web/reveal.js.',
    prompt:
      'Organiza el contenido en formato de diapositivas modulares concisas aptas para presentación web interactiva o exportación limpia.',
    builtin: true,
  },
  {
    id: 'builtin-html-to-ppt',
    command: '/html-to-ppt',
    title: 'HTML/Web a PowerPoint',
    category: 'Presentaciones',
    description: 'Adapta contenido web o HTML adjunto a diapositivas de PowerPoint.',
    prompt:
      'Lee el contenido HTML adjunto o pegado y adáptalo a diapositivas ejecutivas limpias eliminando ruido de navegación y resaltando los mensajes clave.',
    builtin: true,
  },

  // ===========================================================================
  // CONVERSIÓN, PLANTILLAS Y FLUJOS
  // ===========================================================================
  {
    id: 'builtin-md-to-office',
    command: '/md-to-office',
    title: 'Markdown a Word / Excel',
    category: 'Plantillas y conversión',
    description: 'Importa notas .md (ej. NotebookLM) con formato nativo de Office.',
    prompt:
      'Lee el archivo Markdown adjunto (`.md`, notas de NotebookLM, etc.) e intégralo en el documento abierto aplicando estilos nativos de encabezados, negritas, listas y tablas sin dejar sintaxis cruda (`##`, `**`).',
    builtin: true,
  },
  {
    id: 'builtin-office-to-md',
    command: '/office-to-md',
    title: 'Exportar documento a Markdown',
    category: 'Plantillas y conversión',
    description: 'Convierte el documento abierto a Markdown limpio para copiar/guardar.',
    prompt:
      'Lee el documento abierto y devuelve una versión fiel y limpia en Markdown estándar (encabezados `#`, listas y tablas Markdown) lista para copiar a NotebookLM, Obsidian o GitHub.',
    builtin: true,
  },
  {
    id: 'builtin-batch-convert',
    command: '/batch-convert',
    title: 'Consolidar varios archivos',
    category: 'Plantillas y conversión',
    description: 'Unifica el contenido de múltiples adjuntos en un formato homogéneo.',
    prompt:
      'Revisa todos los archivos adjuntos de la conversación, unifica su estructura y estilo en un formato homogéneo e intégralos de forma ordenada en el documento activo.',
    builtin: true,
  },
  {
    id: 'builtin-batch-processor',
    command: '/batch-processor',
    title: 'Procesamiento por lotes',
    category: 'Plantillas y conversión',
    description: 'Aplica una misma transformación repetitiva a todas las secciones/filas.',
    prompt:
      'Aplica de forma sistemática y uniforme la misma regla de transformación a cada sección, tabla o fila del documento abierto, verificando consistencia de principio a fin.',
    builtin: true,
  },
  {
    id: 'builtin-form-builder',
    command: '/form-builder',
    title: 'Creador de formularios',
    category: 'Plantillas y conversión',
    description: 'Diseña cuestionarios, encuestas o fichas estructuradas en tabla.',
    prompt:
      'Diseña un formulario o ficha de recogida de datos bien estructurado en Word o Excel con secciones claras, campos obligatorios, opciones de respuesta y validaciones.',
    builtin: true,
  },
  {
    id: 'builtin-template-engine',
    command: '/template-engine',
    title: 'Rellenar plantilla con datos',
    category: 'Plantillas y conversión',
    description: 'Sustituye marcadores de una plantilla usando datos de otro archivo.',
    prompt:
      'Identifica los marcadores o campos variables del documento plantilla abierto, extrae los valores reales del Excel abierto o archivo adjunto y sustitúyelos manteniendo intacto el diseño original.',
    builtin: true,
  },
  {
    id: 'builtin-doc-pipeline',
    command: '/doc-pipeline',
    title: 'Pipeline multiarchivo Office',
    category: 'Plantillas y conversión',
    description: 'Extrae datos de Excel/PDF y genera secciones actualizadas en Word.',
    prompt:
      'Ejecuta un flujo integrado entre fuentes: lee los datos actualizados desde los libros de Excel abiertos o archivos adjuntos, verifica cálculos y redacta o actualiza las tablas y conclusiones en el documento activo.',
    builtin: true,
  },
  {
    id: 'builtin-office-mcp',
    command: '/office-mcp',
    title: 'Diagnóstico y herramientas MCP',
    category: 'Flujos y MCP',
    description: 'Inspecciona documentos conectados, estilos y capacidades de Office.js.',
    prompt:
      'Inspecciona el estado de los documentos conectados en `office-live-mcp` (Word, Excel, PowerPoint), resume su estructura actual y confirma qué operaciones avanzadas están disponibles sin modificar nada.',
    builtin: true,
  },
  {
    id: 'builtin-mcp-hub',
    command: '/mcp-hub',
    title: 'Integración de fuentes y MCP',
    category: 'Flujos y MCP',
    description: 'Coordina múltiples fuentes adjuntas y documentos abiertos.',
    prompt:
      'Inventaría todas las fuentes activas en esta conversación (documentos abiertos en Office + archivos locales adjuntos), explica qué información aporta cada una y detecta si falta algún archivo clave.',
    builtin: true,
  },
  {
    id: 'builtin-n8n-workflow',
    command: '/n8n-workflow',
    title: 'Diseñar flujo automatizado',
    category: 'Flujos y MCP',
    description: 'Documenta y diseña automatizaciones repetitivas para tareas de oficina.',
    prompt:
      'Analiza el proceso manual descrito en el documento y diseña una especificación clara de flujo automatizado paso a paso (disparadores, transformaciones, validaciones y salidas).',
    builtin: true,
  },
]
