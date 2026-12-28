# Gemini for Msft Local (v10)

Alternativa libre y local estilo **Claude for Microsoft 365**, pensada para trabajar directamente dentro de **Microsoft Word**, **Microsoft Excel** y **Microsoft PowerPoint** utilizando tu cuenta de **Google / Gemini a través de Google Antigravity** (en lugar de una suscripción de Anthropic).

<p align="center">
  <img src="./docs/interface-word.png" alt="Interfaz de Gemini for Msft en Microsoft Word" width="380">
</p>

> **Aviso importante sobre el proyecto:**
> - **Creado con ayuda de IA:** todo este complemento, su puente MCP local y su documentación han sido diseñados y generados con la ayuda de la IA de **Google Antigravity**.
> - **No soy desarrollador:** este proyecto se publica de forma abierta para ayudar a otros usuarios, pero **puede contener bugs, fallos o comportamientos inesperados**.
> - **Requisito imprescindible:** necesitas una **cuenta activa de Google Antigravity** (con sesión iniciada en tu ordenador) para poder ejecutar este complemento. No requiere claves de API externas de pago por token; utiliza exclusivamente los modelos y límites incluidos en tu sesión de Antigravity.

---

## Arquitectura (100 % local en `127.0.0.1`)

```text
[Google Antigravity (Tu cuenta / sesión local de agy CLI)]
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
- **Selector de modelos real y monitor de cuota:** cambia en vivo (incluso dentro de la misma conversación) entre familias **Gemini** (`Neon`, `Carbon`, `Helium`, `Hydrogen`, `Orchestrator`) y **Claude** (`Opus 5.5`, `Sonnet 5.5`) disponibles en tu cuenta de Antigravity, con niveles de esfuerzo, etiqueta del modelo real en cada respuesta y anillos de cuota (*Ver uso*).
- **Catálogo de 97 skills + autocompletado `/` en cualquier parte + Multi-Skill:**
  - Skills destacadas automáticas según la app abierta: **6 de Word** (`/check-doc`, `/copy-edit`, `/summarize-contract`, `/flag-issues`, `/industry-overview`, `/storylining`), **6 financieras de Excel** (`/format-pnl`, `/excel-charts`, `/variance-commentary`, `/audit-ledger`, `/three-statement`, `/cashflow-13w`) y **6 de PowerPoint**.
  - Escribe `/` en cualquier punto del prompt para insertar y combinar varias skills en un mismo mensaje (ej.: `/check-doc y además aplica /copy-edit al párrafo 3`).
  - Gestor integrado para crear tus propias skills personalizadas.
- **Selección bidireccional `@Selección` / `@Quote` y citas clicables:**
  - Detecta al instante texto, palabras, párrafos, celdas, tablas, imágenes o rangos/fórmulas de Excel seleccionados; permite fijar múltiples citas (`+ Fijar`).
  - Citas clicables (`Párrafo #N` en Word, `'Hoja'!A1:D10` en Excel) que saltan directo al punto exacto del documento.
- **Seguridad y control de cambios:** permiso previo antes de editar (`Enter` / `Ctrl+Enter` / `Esc`), alerta roja de *Posible pérdida de datos* ante borrados, *Track Changes* nativo en Word y lectura cruzada entre archivos abiertos bloqueando escrituras involuntarias en otros documentos.
- **Contexto, historial dual y UX:** barra superior de fuentes (`Abierto` vs `Adjunto` para `.md` de NotebookLM, PDFs, Office e imágenes), instrucciones persistentes por aplicación, historial dual (**Este documento** / **Todas**) con renombrado inline, compositor redimensionable, dictado por voz, **Modo claro / Modo oscuro** completo y contador de mantenimiento semanal.

---

## Instalación rápida (Windows 10 / 11 · Sin permisos de administrador)

### Requisitos
1. **Windows 10 / 11** con **Microsoft Office** de escritorio (Word, Excel y/o PowerPoint).
2. **Cuenta de Google Antigravity** activa e instalada en el equipo (junto con `agy` CLI).
3. **Node.js v18+** (si no está instalado, Antigravity puede instalarlo en ámbito de usuario sin permisos de administrador).

### Opción 1 — Instalación automática con Google Antigravity (Recomendada)
1. Descarga `Gemini-for-Msft-v10-Portable.zip` desde [**Releases**](https://github.com/enmanuelhdzzz/Gemini_for_Msft_local/releases) (o clona este repositorio).
2. Pasa el archivo a tu **Google Antigravity** junto con el prompt de [`PROMPT_PARA_ANTIGRAVITY.txt`](./PROMPT_PARA_ANTIGRAVITY.txt).

### Opción 2 — Instalador en 1 clic
1. Ejecuta **`INSTALAR.bat`** (cero UAC: genera un certificado TLS local único de 10 años para `localhost`, lo confía en `Cert:\CurrentUser\Root`, registra el catálogo de Office, actualiza `mcp_config.json` con copia de seguridad e instala el auto-arranque silencioso).
2. Reinicia **Google Antigravity** y abre en Word o Excel: **Inicio → Complementos → Carpeta compartida → Gemini for Msft**.

---

## Documentación incluida

- **[Manual de Instalación](./MANUAL_DE_INSTALACION.md)** — Requisitos, instalación asistida por IA, instalación manual, verificación de puertos y solución de problemas.
- **[Manual de Uso y Guía de Servicio](./MANUAL_DE_USO.md)** — Guía completa de todas las funciones, skills, atajos, permisos y almacenamiento local.
- **[Prompt maestro para Antigravity](./PROMPT_PARA_ANTIGRAVITY.txt)** — Listo para copiar y pegar en otro ordenador.

---

## Licencia libre y descargo de responsabilidad (Disclaimer)

Este proyecto es **completamente libre y de código abierto** bajo la **Licencia MIT** (consulta [`LICENSE`](./LICENSE)): puedes usarlo, copiarlo, modificarlo y redistribuirlo libremente.

**Exención total de responsabilidad:**
- Este software se proporciona **"TAL CUAL" (*AS IS*)**, sin garantía de ningún tipo, expresa ni implícita, y **puede contener errores o bugs** al haber sido creado con ayuda de IA por una persona que no es desarrolladora profesional.
- El autor **no asume ninguna responsabilidad** por daños directos o indirectos, pérdida o corrupción de documentos, fallos de funcionamiento ni por **consecuencias legales, contractuales, regulatorias o de privacidad y protección de datos** derivadas de su instalación o uso.
- Cada usuario es el único responsable de revisar las políticas de privacidad de Google Antigravity / Microsoft Office y de decidir qué documentos o información procesa con esta herramienta (especialmente en entornos corporativos o con datos confidenciales).
- Este proyecto no está afiliado, respaldado ni patrocinado por Google LLC, Microsoft Corporation ni Anthropic PBC.

---

## Créditos

Construido sobre el proyecto de código abierto [`office-live-mcp`](https://github.com/benjaminfrombe/office-live-mcp) (MIT License) e inspirado en el catálogo abierto [`claude-office-skills/skills`](https://github.com/claude-office-skills/skills).
