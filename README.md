# Gemini for Msft Local (v11)

Alternativa libre y 100 % local estilo **Claude for Microsoft 365**, creada para trabajar directamente dentro de **Microsoft Word**, **Microsoft Excel** y **Microsoft PowerPoint** utilizando tu cuenta de **Google / Gemini a través de Google Antigravity** (en lugar de una cuenta de Anthropic).

> **Aviso importante sobre el proyecto:**
> - **Creado con ayuda de IA:** todo este complemento, su puente MCP local, sus scripts y su documentación han sido diseñados y construidos con ayuda de la IA de **Google Antigravity**.
> - **No soy desarrollador:** este repositorio se comparte de forma abierta para que cualquiera pueda usarlo o mejorarlo, pero **puede contener bugs, fallos o comportamientos inesperados**.
> - **Requisito imprescindible:** necesitas una **cuenta activa de Google Antigravity** (con sesión iniciada en tu ordenador) para poder ejecutarlo. No usa claves de API externas ni facturación por tokens: consume únicamente la cuota incluida en tu suscripción de Antigravity.

---

## Mini-tutorial visual: cómo funciona en Word, Excel y PowerPoint

### 1. Integración nativa en Microsoft Word, Excel y PowerPoint + 97 Skills versátiles
El complemento detecta automáticamente qué aplicación de Office tienes abierta y adapta sus **6 skills destacadas de inicio** (además de integrar un catálogo completo de **97 skills** procedentes del repositorio abierto [`claude-office-skills/skills`](https://github.com/claude-office-skills/skills) y de flujos oficiales de Office):

- **En Word:** `/check-doc`, `/copy-edit`, `/summarize-contract`, `/flag-issues`, `/industry-overview`, `/storylining` (más `/work-comments`, revisión de contratos, memorias, APA/Zotero, etc.).
- **En Excel:** `/format-pnl`, `/excel-charts`, `/variance-commentary`, `/audit-ledger`, `/three-statement`, `/cashflow-13w` (más `/opex-review`, `/explain-formulas`, modelado DCF y análisis de datos).
- **En PowerPoint:** `/storylining`, `/ppt-visual`, `/pptx-manipulation`, `/ai-slides`, `/dev-slides`, `/md-slides`.
- **Multi-Skill + `/` en cualquier parte:** escribe `/` al principio o en mitad de cualquier frase para insertar y combinar varias skills en un mismo prompt (ej.: *`/check-doc y además aplica /copy-edit solo al párrafo 3`*), o crea tus propias skills personalizadas.

| Microsoft Word (skills de redacción y auditoría) | Microsoft Excel (skills financieras + Word detectado en Contexto) |
| :---: | :---: |
| ![Gemini for Msft en Microsoft Word](./docs/01-word-panel.jpg) | ![Gemini for Msft en Microsoft Excel](./docs/02-excel-panel.png) |

---

### 2. Selector de versiones de Gemini / Claude, cuota real y Mantenimiento MCP semanal (7 días)
Desde el desplegable inferior puedes elegir en cualquier momento (incluso en mitad de una conversación) entre las distintas versiones y esfuerzos de **Gemini** (`Neon`, `Carbon`, `Helium`, `Hydrogen`, `Orchestrator`) y los modelos **Claude** disponibles en tu cuenta (`Claude Opus 5.5`, `Claude Sonnet 5.5`), consultar tu cuota en vivo (**Ver uso**) y controlar la salud del MCP:

- **Contador de actualización integrado:** te muestra exactamente cuánto tiempo hace desde la última revisión del MCP (por ejemplo, `Hace 2 d 7 h`).
- **Aviso automático cada semana (7 días):** al cumplirse 7 días sin actualizar, aparece un banner recordatorio para que nunca te quedes sin los nuevos modelos o capacidades.
- **Actualización asistida en 1 clic:** al pulsar **Mantenimiento MCP → Actualizar y optimizar en Antigravity**, copia el prompt maestro de actualización y abre Google Antigravity para sincronizar nuevos modelos, formatos y limpiar cachés antiguas automáticamente.

<p align="center">
  <img src="./docs/03-modelos-mantenimiento.png" alt="Selector de modelos Gemini y Claude, uso de cuota y Mantenimiento MCP semanal" width="440">
</p>

---

### 3. Permisos totales o parciales, trazabilidad con Track Changes e instrucciones persistentes
Pulsa el icono de **escudo** junto al compositor para controlar exactamente cómo edita la IA tus documentos:

- **Permisos parciales o totales:** elige entre **Pedir permiso antes de editar** (muestra cada cambio antes de aplicarlo, con **alerta roja de posible pérdida de datos** si algo se va a borrar) o **Aceptar todas las ediciones**.
- **Trazabilidad visual en Word (`Track Changes`):** activa el **Control de cambios** nativo de Word (*Preguntar* / *Siempre ON* / *Desactivado*) para auditar cada palabra modificada y aceptarla o rechazarla una a una (además de `Ctrl + Z`).
- **Trabajo entre archivos abiertos:** lee los demás Word/Excel que tengas abiertos en segundo plano, pero solo edita el documento activo (mostrando aviso explícito si una acción cruza archivos).
- **Instrucciones persistentes por aplicación:** guarda tus reglas fijas independientes para Word, Excel y PowerPoint (tono, APA 7, separador de miles, entradas en azul y fórmulas en negro, moneda, etc.).

<p align="center">
  <img src="./docs/04-permisos-multiarchivo.png" alt="Control de permisos, archivos abiertos en Office e instrucciones persistentes" width="440">
</p>

---

### 4. Nuevo espacio colaborativo (P2P cifrado + Outlook *Shared with me*)
La novedad principal de **v11** es el **espacio colaborativo** (icono de dos personas en la barra superior), pensado para trabajar de forma conjunta con otra persona **sin tener que pasarse documentos y Excel constantemente por correo o WhatsApp**:

- **Enlace P2P cifrado y personal (puerto HTTPS `:8793` + clave privada compartida):** conecta dos equipos (en la misma Wi-Fi o por Internet mediante Tailscale) compartiendo una clave secreta única. Tu puente principal sigue 100 % aislado en `127.0.0.1:8791`.
- **Lectura en vivo de los Excel/Word del otro equipo (solo lectura):** puedes ver en tu barra **Contexto** los archivos autorizados que tiene abiertos tu compañero y extraer datos directamente de sus hojas de Excel o documentos de Word **sin tener que abrirlos tú y sin sobrescribir ni modificar nunca nada en el equipo amigo**.
- **Avisos instantáneos de PDFs adjuntos:** cuando la otra persona adjunta un PDF en su panel trabajando sobre un documento compartido, te salta un aviso en tiempo real indicando qué PDF ha sido para incorporarlo a tu contexto en 1 clic (o de forma automática).
- **Outlook / OneDrive *Shared with me* (Microsoft Graph):** conecta tu cuenta mediante el flujo oficial Device Code (sin secretos) para listar y cargar tus archivos de *Compartido conmigo* y usarlos como filtro automático de compartición P2P.
- **Cuentas y cuotas separadas:** cada persona sigue utilizando su propia cuenta y cuota de Google Antigravity.

<p align="center">
  <img src="./docs/05-colaboracion-p2p.png" alt="Panel de Colaboración P2P cifrado y Outlook Shared with me" width="400">
</p>

---

### 5. Historial dual entre documentos, `@Selección`, citas clicables y Modo claro / oscuro
- **Historial dual (`Este documento` y `Todas`) con títulos editables:** consulta solo las conversaciones del archivo actual o accede a **Todas** para continuar en Word una conversación que empezaste en Excel (y viceversa), sin perder el contexto.
- **Modo claro y Modo oscuro completo:** interruptor luna/sol en la barra superior sincronizado automáticamente entre Word, Excel y PowerPoint.
- **Selección bidireccional `@Selección` / `@Quote`:** selecciona texto, párrafos, celdas, imágenes o rangos/fórmulas de Excel para editarlos con precisión quirúrgica (y pulsa `+ Fijar` para combinar varias selecciones).
- **Citas clicables:** haz clic en `Párrafo #N` (Word) o `'Hoja'!C42` (Excel) en cualquier respuesta para saltar directo a ese punto del documento.
- **Compositor ampliable y dictado por voz:** arrastra la barra superior del cuadro de texto para escribir cómodamente o usa el icono de micrófono.

---

## Arquitectura técnica

```text
[Tu Google Antigravity (agy CLI)]                 [Google Antigravity de tu compañero]
        │ MCP stdio + SSE (:8791)                                │ MCP stdio + SSE (:8791)
        ▼                                                        ▼
[Puente Local 127.0.0.1:8791/8792] ◄── HTTPS :8793 (Solo lectura + Clave P2P) ──► [Puente Par]
   ├── Word / Excel / PowerPoint (Office.js)                                         ├── Excel / Word compartidos
   └── Opcional: Microsoft Graph (Outlook Shared with me)
```

---

## Instalación rápida (Windows 10 / 11 · Cero permisos de administrador)

### Requisitos
1. **Windows 10 / 11** con **Microsoft Office** de escritorio (Word, Excel y/o PowerPoint).
2. **Cuenta de Google Antigravity** activa e instalada en tu PC (con `agy` CLI).
3. **Node.js v18+** (si no lo tienes, Antigravity puede instalarlo en ámbito de usuario sin UAC).

### Opción 1 — Instalación automática con Google Antigravity (Recomendada)
1. Descarga `Gemini-for-Msft-v11-Portable.zip` desde [**Releases**](https://github.com/enmanuelhdzzz/Gemini_for_Msft_local/releases) (o clona este repositorio).
2. Pasa el archivo a tu **Google Antigravity** junto con el prompt incluido en [`PROMPT_PARA_ANTIGRAVITY.txt`](./PROMPT_PARA_ANTIGRAVITY.txt).

### Opción 2 — Instalador en 1 clic
1. Descomprime el `.zip` y ejecuta **`INSTALAR.bat`** (cero UAC: genera tu certificado TLS local de 10 años para `localhost`, lo confía en `Cert:\CurrentUser\Root`, registra el catálogo de Office, actualiza `mcp_config.json` con copia de seguridad e instala el auto-arranque silencioso).
2. Reinicia **Google Antigravity** y abre en Word, Excel o PowerPoint: **Inicio → Complementos → Carpeta compartida → Gemini for Msft**.

---

## Documentación completa

- **[Manual de Instalación](./MANUAL_DE_INSTALACION.md)** — Requisitos, instalación asistida por IA, instalación manual, verificación de puertos y resolución de problemas.
- **[Manual de Uso y Guía de Servicio](./MANUAL_DE_USO.md)** — Mini-tutorial completo paso a paso de todas las funciones, skills, permisos, historial dual y colaboración P2P / Outlook.
- **[Prompt maestro para Antigravity](./PROMPT_PARA_ANTIGRAVITY.txt)** — Listo para copiar y pegar en cualquier ordenador.

---

## Licencia libre y descargo de responsabilidad (Disclaimer)

Este proyecto es **completamente libre y de código abierto** bajo la **Licencia MIT** (consulta [`LICENSE`](./LICENSE)): puedes usarlo, copiarlo, modificarlo y redistribuirlo libremente.

**Exención total de responsabilidad:**
- Este software se proporciona **"TAL CUAL" (*AS IS*)**, sin garantía de ningún tipo, expresa ni implícita, y **puede contener errores o bugs** al haber sido creado con ayuda de IA por una persona que no es desarrolladora profesional.
- El autor **no asume ninguna responsabilidad** por daños directos o indirectos, pérdida o corrupción de documentos, fallos de funcionamiento ni por **consecuencias legales, contractuales, regulatorias o de privacidad y protección de datos** derivadas de su instalación o uso.
- Cada usuario es el único responsable de revisar las políticas de privacidad de Google Antigravity / Microsoft Office y de decidir qué documentos o información procesa o comparte con esta herramienta.
- Este proyecto es independiente y no está afiliado, respaldado ni patrocinado por Google LLC, Microsoft Corporation ni Anthropic PBC.

---

## Créditos

Construido sobre el proyecto de código abierto [`office-live-mcp`](https://github.com/benjaminfrombe/office-live-mcp) (MIT License) e inspirado en el catálogo abierto [`claude-office-skills/skills`](https://github.com/claude-office-skills/skills).
