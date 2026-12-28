# Gemini for Msft Local (v10)

Asistente de IA **100 % local** integrado directamente en el panel lateral de **Microsoft Word**, **Microsoft Excel** y **Microsoft PowerPoint**, conectado en tiempo real a través de `Office.js` y **MCP (Model Context Protocol)** usando exclusivamente tu sesión local de **Google Antigravity** (cero claves de API externas, cero costes adicionales por token y ejecución estricta en `127.0.0.1`).

```text
[Google Antigravity (Sesión del usuario / agy CLI)]
        │  MCP (stdio) + Backend SSE local (127.0.0.1:8791)
        ▼
[Puente Local HTTPS/WSS (Node.js · localhost:8791 / 8792)]
        ├──► [Panel "Gemini for Msft" en Microsoft Word (Office.js)]
        ├──► [Panel "Gemini for Msft" en Microsoft Excel (Office.js)]
        └──► [Panel "Gemini for Msft" en Microsoft PowerPoint (Office.js)]
```

---

## Características principales

- **Edición en vivo y reversible (`Office.js`):** lee, audita y edita párrafos, estilos, tipografía, interlineado, tablas, imágenes, fórmulas reales de Excel, gráficos, formato condicional y diapositivas directamente en memoria (`Ctrl + Z` y *Control de cambios* nativo de Word).
- **Selector de modelos real y monitor de cuota:** cambia en vivo (incluso dentro de la misma conversación) entre familias **Gemini** (`Neon`, `Carbon`, `Helium`, `Hydrogen`, `Orchestrator`) y **Claude** (`Opus 5.5`, `Sonnet 5.5`) con niveles de esfuerzo, verificación del modelo real en cada respuesta y anillos de cuota (*Ver uso*).
- **Catálogo de 97 skills + autocompletado `/` en cualquier parte + Multi-Skill:**
  - Skills destacadas automáticas según la app abierta: **6 de Word** (`/check-doc`, `/copy-edit`, `/summarize-contract`, `/flag-issues`, `/industry-overview`, `/storylining`), **6 financieras de Excel** (`/format-pnl`, `/excel-charts`, `/variance-commentary`, `/audit-ledger`, `/three-statement`, `/cashflow-13w`) y **6 de PowerPoint**.
  - Escribe `/` en cualquier punto del prompt para insertar y combinar varias skills en un mismo mensaje (ej.: `/check-doc y además aplica /copy-edit al párrafo 3`).
  - Gestor integrado para crear tus propias skills personalizadas.
- **Selección bidireccional `@Selección` / `@Quote` y citas clicables:**
  - Detecta al instante texto, palabras, párrafos, celdas, tablas, imágenes o rangos/fórmulas de Excel seleccionados; permite fijar múltiples citas (`+ Fijar`).
  - Citas clicables (`Párrafo #N` en Word, `'Hoja'!A1:D10` en Excel) que saltan directo al punto exacto del documento.
- **Seguridad y gobierno de cambios:** permiso previo antes de editar (`Enter` / `Ctrl+Enter` / `Esc`), alerta roja de *Posible pérdida de datos* ante borrados, *Track Changes* nativo en Word y lectura cruzada entre archivos abiertos bloqueando escrituras involuntarias en otros documentos.
- **Contexto, historial dual y UX:** barra superior de fuentes (`Abierto` vs `Adjunto` para `.md` de NotebookLM, PDFs, Office e imágenes), instrucciones persistentes por aplicación, historial dual (**Este documento** / **Todas**) con renombrado inline, compositor redimensionable, dictado por voz, **Modo claro / Modo oscuro** completo y contador de mantenimiento semanal.

---

## Instalación rápida (Windows 10 / 11 · Sin permisos de administrador)

### Opción 1 — Instalación automática con Google Antigravity (Recomendada)
1. Descarga `Gemini-for-Msft-v10-Portable.zip` desde la sección [**Releases**](https://github.com/enmanuelhdzzz/Gemini_for_Msft_local/releases) (o clona este repositorio).
2. Pasa el archivo a tu **Google Antigravity** junto con el prompt incluido en [`PROMPT_PARA_ANTIGRAVITY.txt`](./PROMPT_PARA_ANTIGRAVITY.txt).

### Opción 2 — Instalador en 1 clic
1. Asegúrate de tener **Node.js v18+** y **Google Antigravity (`agy`)**.
2. Ejecuta **`INSTALAR.bat`** (cero UAC: genera un certificado TLS local único de 10 años para `localhost`, lo confía en `Cert:\CurrentUser\Root`, registra el catálogo de Office, actualiza `mcp_config.json` con copia de seguridad e instala el auto-arranque silencioso).
3. Reinicia **Google Antigravity** y abre en Word o Excel: **Inicio → Complementos → Carpeta compartida → Gemini for Msft**.

---

## Documentación incluida

- **[Manual de Instalación](./MANUAL_DE_INSTALACION.md)** — Requisitos, instalación asistida por IA, instalación manual, verificación de puertos y solución de problemas.
- **[Manual de Uso y Guía de Servicio](./MANUAL_DE_USO.md)** — Guía completa de todas las funciones, skills, atajos, permisos y almacenamiento local.
- **[Prompt maestro para Antigravity](./PROMPT_PARA_ANTIGRAVITY.txt)** — Listo para copiar y pegar en otro ordenador.

---

## Privacidad y seguridad

- El puente escucha **exclusivamente en `127.0.0.1`** (`8791` HTTPS/WSS y `8792` MCP HTTP interno) con token de sesión local (`X-Bridge-Token`).
- Este repositorio no contiene certificados, claves, conversaciones ni datos personales. Cada instalación genera su propio certificado autofirmado local y guarda sus datos en `%USERPROFILE%\.office-live-mcp\`.

---

## Créditos y licencia

Construido sobre el proyecto de código abierto [`office-live-mcp`](https://github.com/benjaminfrombe/office-live-mcp) (MIT License) e inspirado en el catálogo abierto [`claude-office-skills/skills`](https://github.com/claude-office-skills/skills). Distribuido bajo licencia **MIT** — consulta [`LICENSE`](./LICENSE).
