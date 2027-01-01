# Gemini for Msft Local (v12)

<p align="center">
  <img src="./docs/00-portada-v12.jpg" alt="Gemini + Antigravity | Microsoft — Gemini for Msft integrado en PowerPoint, Outlook, Excel y Word" width="900">
</p>

Alternativa libre y 100 % local estilo **Claude for Microsoft 365** y **Gemini for Microsoft 365**, creada para trabajar directamente dentro de **Microsoft Word**, **Microsoft Excel**, **Microsoft PowerPoint** y **Microsoft Outlook** utilizando tu cuenta de **Google / Gemini a través de Google Antigravity** (sin claves de API externas ni costes adicionales por tokens).

---

## 🎬 Vídeo Tutorial Completo en YouTube (v12 · Word, Excel, PowerPoint y Outlook)

[![Ver tutorial completo en YouTube — Gemini for Msft Local v12](./docs/00-portada-v12.jpg)](https://youtu.be/EoPdmpYItp4)

- **Ver en YouTube (sin subtítulos incrustados, 1080p):** **[`https://youtu.be/EoPdmpYItp4`](https://youtu.be/EoPdmpYItp4)**
- **Descargar MP4 en GitHub Releases (`v12.0.0`):** [Con subtítulos quemados (`Gemini_for_Msft_Local_v12_Tutorial_Full.mp4`)](https://github.com/enmanuelhdzzz/Gemini_for_Msft_local/releases/download/v12.0.0/Gemini_for_Msft_Local_v12_Tutorial_Full.mp4) · [Sin subtítulos (`Gemini_for_Msft_Local_v12_Tutorial_NoSubs.mp4`)](https://github.com/enmanuelhdzzz/Gemini_for_Msft_local/releases/download/v12.0.0/Gemini_for_Msft_Local_v12_Tutorial_NoSubs.mp4)

> **🤖 Vídeo grabado, editado y producido íntegramente con ayuda de IA (0 € en APIs externas):**
> Grabación real en vivo a velocidad 1× en Windows sobre Word, Excel, PowerPoint y Outlook mediante **Google Antigravity** (`/toma-control` + **FFmpeg**), diseño de portada y recursos con **Nano Banana** y locución generada con IA en español de España.

> **Aviso importante sobre el proyecto:**
> - **Creado con ayuda de IA:** todo este complemento, su puente MCP local, sus scripts, sus controles de seguridad y su documentación han sido diseñados y construidos con ayuda de la IA de **Google Antigravity**.
> - **No soy desarrollador:** este repositorio se comparte de forma abierta para que cualquiera pueda usarlo o mejorarlo, pero **puede contener bugs, fallos o comportamientos inesperados**.
> - **Requisito imprescindible:** necesitas una **cuenta activa de Google Antigravity** (con sesión iniciada en tu ordenador) para poder ejecutarlo. No utiliza claves de API externas (ni Gemini API, ni AI Studio, ni OpenAI, ni Anthropic): consume únicamente la cuota incluida en tu suscripción de Antigravity.

---

## Novedades principales en v12

- **Soporte nativo para Microsoft Outlook (Web y Escritorio):** lee hilos de correo segmentados, redacta respuestas fundamentadas cruzando datos de tus Word/Excel abiertos y fija el panel con **SupportsPinning** (inspirado en el proyecto Apache-2.0 [`GoogleCloudPlatform/gemini-for-microsoft-365`](https://github.com/GoogleCloudPlatform/gemini-for-microsoft-365)).
- **103 Skills adaptadas a las 4 aplicaciones:** añadidas 6 skills dedicadas para Outlook (`/draft-reply`, `/summarize-thread`, `/extract-tasks`, `/meeting-brief`, `/polish-email`, `/suspicious-email`) y la nueva skill **`/canva-style`** para PowerPoint (presentaciones 16:9 modernas estilo Canva con paleta coherente, tarjetas y jerarquía visual clara).
- **Botón unificado `+` y menciones `@` (`@plugins`, `@personas`, `@archivos`):** un solo botón `+` agrupa *Adjuntar archivo*, *Insertar Skill (`/`)* y *Etiquetar (`@`)*. Al escribir `@` puedes invocar directamente tus **plugins instalados de Antigravity** (`@Gmail`, `@GoogleDrive`, `@GoogleCalendar`, `@GitHub`, `@Canva`, `@GoogleMaps`), compañeros P2P, contactos de Outlook o documentos abiertos.
- **Vinculación P2P en 1 clic por correo + código 2FA de 6 dígitos:** conecta dos equipos sin configurar puertos ni claves a mano (invitación `GMSFT1-...` + código 2FA de un solo uso válido 15 min, máximo 5 intentos).
- **Mantenimiento semanal inteligente con resolución de conflictos:** compara tu versión local con este repositorio de GitHub, adquiere solo las novedades sin perder tus mejoras privadas locales y, si detecta un conflicto con código o skills locales, se detiene y te pregunta antes de sobrescribir.
- **Código depurado y doble verificación de seguridad:** eliminados 9 archivos heredados de OpenCode, bundles minificados (-48,5 %), protección contra DOM XSS, SSRF, DNS Rebinding, Path Traversal e inyección de flags CLI, y *rate-limiting* en el puerto P2P.

---

## Mini-tutorial visual: cómo funciona en Word, Excel, PowerPoint y Outlook

### 1. Integración nativa en Word, Excel, PowerPoint y Outlook + 103 Skills versátiles
El complemento detecta automáticamente qué aplicación de Microsoft 365 tienes abierta y adapta sus **6 skills destacadas de inicio** (dentro de un catálogo completo de **103 skills** basadas en [`claude-office-skills/skills`](https://github.com/claude-office-skills/skills) y flujos oficiales de Office):

- **En Word:** `/check-doc`, `/copy-edit`, `/summarize-contract`, `/flag-issues`, `/industry-overview`, `/storylining` (más revisión de comentarios, APA/Zotero, contratos, etc.).
- **En Excel:** `/format-pnl`, `/excel-charts`, `/variance-commentary`, `/audit-ledger`, `/three-statement`, `/cashflow-13w` (más modelado financiero, fórmulas dinámicas y auditoría).
- **En PowerPoint:** `/storylining`, `/ppt-visual`, `/pptx-manipulation`, `/ai-slides`, `/dev-slides`, **`/canva-style`** (además de `/md-slides` en el catálogo; puedes combinarlas con `@Canva` si tienes el plugin conectado).
- **En Outlook:** `/draft-reply`, `/summarize-thread`, `/extract-tasks`, `/meeting-brief`, `/polish-email`, `/suspicious-email`.
- **Multi-Skill + `/` en cualquier parte:** escribe `/` al principio o en mitad de cualquier frase para combinar varias skills en un mismo prompt (ej.: *`/check-doc y además aplica /copy-edit solo al párrafo 3`*), o crea tus propias skills personalizadas.

| Microsoft Word (skills de redacción y auditoría) | Microsoft Excel (skills financieras + contexto cruzado) |
| :---: | :---: |
| ![Gemini for Msft en Microsoft Word](./docs/01-word-panel.jpg) | ![Gemini for Msft en Microsoft Excel](./docs/02-excel-panel.png) |

<p align="center">
  <img src="./docs/06-outlook-panel.png" alt="Gemini for Msft integrado en Microsoft Outlook con sus 6 skills nativas y detección de Word abierto" width="820">
</p>
<p align="center"><em>Microsoft Outlook con Gemini for Msft fijado en el panel lateral, detectando en tiempo real el documento de Word abierto en segundo plano y las 6 skills nativas de correo.</em></p>

---

### 2. Botón unificado `+` y menciones inteligentes `@` (Plugins de Antigravity, personas y archivos)
En el compositor inferior dispones de un botón unificado **`+`** que reúne las tres acciones clave sin recargar la interfaz, más el acceso rápido **`@`**:

- **Adjuntar archivo local:** `.md` (por ejemplo, cuadernos de NotebookLM), PDFs, Word, Excel, CSV o imágenes.
- **Insertar Skill (`/`):** abre el catálogo completo de 103 skills o combínalas escribiendo `/` en cualquier punto del texto.
- **Etiquetar (`@`):** escribe `@` para autocompletar e inyectar contexto real de:
  - **Tus plugins de Google Antigravity instalados:** `@Gmail`, `@GoogleDrive`, `@GoogleCalendar`, `@GitHub`, `@Canva`, `@GoogleMaps`.
  - **Personas y colaboradores:** tu compañero P2P conectado, remitentes de Outlook o propietarios de *Shared with me*.
  - **Documentos en vivo:** otros Word, Excel, PowerPoint u Outlook abiertos en local o compartidos por tu par.

<p align="center">
  <img src="./docs/07-menu-unificado-plus.png" alt="Menú unificado + para adjuntar archivos, insertar /skills y etiquetar @personas, plugins o archivos" width="440">
</p>

---

### 3. Selector de modelos Gemini / Claude, cuota real y Mantenimiento MCP semanal (7 días)
Desde el desplegable inferior puedes cambiar en vivo (incluso en mitad de una conversación) entre las familias y esfuerzos de **Gemini** (`Neon`, `Carbon`, `Helium`, `Hydrogen`, `Orchestrator`) y los modelos **Claude** disponibles en tu cuenta (`Claude Opus 5.5`, `Claude Sonnet 5.5`), revisar tu cuota restante (**Ver uso**) y mantener tu instalación siempre al día:

- **Contador de actualización integrado:** te muestra exactamente cuántos días y horas han pasado desde la última revisión (ej. `Hace 2 d 7 h`) y lanza un aviso automático cada **7 días**.
- **Actualización inteligente en 1 clic sin perder tus mejoras locales:** al pulsar **Mantenimiento MCP → Actualizar y optimizar en Antigravity**, compara tu versión actual con este GitHub, integra solo las novedades pendientes preservando tus personalizaciones locales y, **si una actualización entra en conflicto con algo de tu instalación local, se detiene y te pregunta explicando exactamente qué choca antes de sobrescribir**.

<p align="center">
  <img src="./docs/03-modelos-mantenimiento.png" alt="Selector de modelos Gemini y Claude, uso de cuota y Mantenimiento MCP semanal" width="440">
</p>

---

### 4. Permisos totales o parciales, trazabilidad con Track Changes e instrucciones persistentes
Pulsa el icono de **escudo** junto al compositor para controlar exactamente cómo modifica la IA tus archivos:

- **Permisos parciales o totales:** elige entre **Pedir permiso antes de editar** (con **alerta roja de posible pérdida de datos** cuando una acción va a eliminar contenido) o **Aceptar todas las ediciones**.
- **Trazabilidad visual en Word (`Track Changes`):** activa el **Control de cambios** nativo de Word (*Preguntar* / *Siempre ON* / *Desactivado*) para aceptar o rechazar cada cambio palabra por palabra (además de `Ctrl + Z`).
- **Trabajo entre archivos abiertos:** lee los demás Word, Excel, PowerPoint y Outlook abiertos en segundo plano, pero solo escribe en el documento activo (mostrando aviso explícito si una acción cruza archivos).
- **Instrucciones persistentes por aplicación:** guarda reglas fijas independientes para Word, Excel, PowerPoint y Outlook.

<p align="center">
  <img src="./docs/04-permisos-multiarchivo.png" alt="Control de permisos, archivos abiertos en Office e instrucciones persistentes" width="440">
</p>

---

### 5. Espacio colaborativo cifrado (1 clic con Email + 2FA, P2P y Outlook *Shared with me*)
Pulsa el icono de **dos personas** en la barra superior para trabajar en equipo sobre documentos y hojas de cálculo **sin enviarse archivos constantemente por correo o WhatsApp**:

- **Vinculación rápida en 1 clic (Email + código 2FA de 6 dígitos):** genera una invitación `GMSFT1-...` lista para enviar por correo y un código 2FA de 6 dígitos (caduca en 15 min, máximo 5 intentos y un solo uso). El compañero pega ambos y queda conectado automáticamente.
- **Modo avanzado P2P cifrado (`HTTPS :8793` + `X-Peer-Key`):** conecta dos PCs en la misma red o por Internet mediante Tailscale manteniendo tu puente principal 100 % aislado en `127.0.0.1:8791`.
- **Lectura en vivo de los Excel/Word del equipo amigo (estrictamente solo lectura):** consulta y extrae datos de las carpetas autorizadas que tiene abiertas tu compañero **sin abrirlos tú y sin poder sobrescribir nunca sus archivos**.
- **Alertas en tiempo real de PDFs adjuntos:** cuando la otra persona adjunta un PDF en un documento compartido, recibes un aviso instantáneo indicando qué archivo ha sido para cargarlo en 1 clic.
- **Outlook / OneDrive *Shared with me* (Microsoft Graph):** conecta tu cuenta con el flujo oficial Device Code (sin secretos) para listar y cargar archivos de *Compartido conmigo* y usarlos como filtro automático de compartición.

| Panel de Colaboración P2P (v11 / vista general) | Configuración P2P cifrada y carpetas autorizadas |
| :---: | :---: |
| ![Panel de Colaboración P2P y Outlook Shared with me](./docs/05-colaboracion-p2p.png) | ![Configuración de enlace P2P cifrado en modo solo lectura](./docs/08-colaboracion-p2p-v12.png) |

---

### 6. Historial dual entre documentos, `@Selección`, citas clicables y Modo claro / oscuro
- **Historial dual (`Este documento` y `Todas`) con títulos editables:** consulta solo las conversaciones del archivo actual o abre en Word una conversación que empezaste en Excel u Outlook (y viceversa).
- **Modo claro y Modo oscuro completo:** interruptor luna/sol sincronizado entre Word, Excel, PowerPoint y Outlook.
- **Selección bidireccional `@Selección` / `@Quote`:** selecciona texto, párrafos, celdas, imágenes o fragmentos de correo para editarlos con precisión (y pulsa `+ Fijar` para combinar varias citas).
- **Citas clicables:** haz clic en `Párrafo #N` (Word) o `'Hoja'!C42` (Excel) para saltar directo a esa ubicación.
- **Compositor ampliable y dictado por voz:** arrastra la barra superior del cuadro de texto o dicta directamente con el icono de micrófono.

---

## Arquitectura y seguridad local (doble verificación)

<p align="center">
  <img src="./docs/00-arquitectura-v12.png" alt="Arquitectura 100 % local de Gemini for Msft Local v12 con doble verificación de seguridad" width="860">
</p>

```text
[Tu Google Antigravity (agy CLI + Plugins @Gmail/@Drive/@Calendar/@GitHub)]
        │ MCP stdio + SSE (:8791) · X-Bridge-Token · Host=localhost estricto
        ▼
[Puente Local 127.0.0.1:8791/8792] ◄── HTTPS :8793 (Solo lectura + 2FA/X-Peer-Key) ──► [Puente Par]
   ├── Word / Excel / PowerPoint / Outlook (Office.js)
   └── Opcional: Microsoft Graph (Outlook Shared with me)
```

Controles de seguridad verificados en auditoría estática y pruebas en vivo:
- **Aislamiento de red:** escucha exclusiva en `127.0.0.1:8791` y `127.0.0.1:8792` (el puerto `:8793` permanece cerrado mientras el modo P2P esté desactivado).
- **Defensa en profundidad:** validación de cabecera `Host` anti-DNS Rebinding (`HTTP 403`), token aleatorio por sesión `X-Bridge-Token` en `/agy/*` y `/file` (`HTTP 401`), bloqueo de Path Traversal (`HTTP 403`), bloqueo anti-SSRF (metadatos cloud y redirecciones no-HTTPS), saneamiento anti-DOM XSS (`escapeHtml` + `markdown-it` con `html: false`), validación estricta anti-inyección de *flags* CLI y *rate-limiting* anti-fuerza bruta en `:8793`.
- **Cero claves de API externas:** ninguna credencial de facturación externa almacenada ni enviada.

---

## Instalación rápida (Windows 10 / 11 · Cero permisos de administrador)

### Requisitos
1. **Windows 10 / 11** con **Microsoft Office** de escritorio (Word, Excel, PowerPoint) y/o **Microsoft Outlook** (Web o Escritorio).
2. **Cuenta de Google Antigravity** activa e instalada en tu PC (con `agy` CLI).
3. **Node.js v18+** (si no lo tienes, Antigravity puede instalarlo en ámbito de usuario sin UAC).

### Opción 1 — Instalación automática con Google Antigravity (Recomendada)
1. Descarga `Gemini-for-Msft-v12-Portable.zip` desde [**Releases**](https://github.com/enmanuelhdzzz/Gemini_for_Msft_local/releases) (o clona este repositorio).
2. Pasa el archivo a tu **Google Antigravity** junto con el prompt incluido en [`PROMPT_PARA_ANTIGRAVITY.txt`](./PROMPT_PARA_ANTIGRAVITY.txt).

### Opción 2 — Instalador en 1 clic
1. Descomprime el `.zip` y ejecuta **`INSTALAR.bat`** (cero UAC: genera tu certificado TLS local de 10 años para `localhost`, lo confía en `Cert:\CurrentUser\Root`, registra el catálogo de Office con los 4 manifiestos, actualiza `mcp_config.json` con copia de seguridad e instala el auto-arranque silencioso).
2. Reinicia **Google Antigravity** y activa el complemento:
   - **Word / Excel / PowerPoint:** **Inicio → Complementos → Carpeta compartida → Gemini for Msft**.
   - **Outlook (Web / Nuevo Outlook):** abre `https://outlook.cloud.microsoft/mail/inclientstore` → **Mis complementos → Complementos personalizados → Agregar desde un archivo** y sube `%LOCALAPPDATA%\office-live-mcp\addin\manifest.outlook-https.xml` (pulsa el icono de **chincheta** arriba a la derecha del panel para dejarlo fijado).

---

## Documentación completa

- **[Manual de Instalación](./MANUAL_DE_INSTALACION.md)** — Requisitos, instalación asistida por IA, instalación manual (Word, Excel, PowerPoint y Outlook), verificación de seguridad y resolución de problemas.
- **[Manual de Uso y Guía de Servicio](./MANUAL_DE_USO.md)** — Mini-tutorial paso a paso de las 102 skills, Outlook, botón `+`, menciones `@`, permisos, historial dual y colaboración P2P con 2FA.
- **[Prompt maestro para Antigravity](./PROMPT_PARA_ANTIGRAVITY.txt)** — Listo para copiar y pegar en cualquier ordenador.

---

## Licencia libre y descargo de responsabilidad (Disclaimer)

Este proyecto es **completamente libre y de código abierto** bajo la **Licencia MIT** (consulta [`LICENSE`](./LICENSE)): puedes usarlo, copiarlo, modificarlo y redistribuirlo libremente.

**Exención total de responsabilidad:**
- Este software se proporciona **"TAL CUAL" (*AS IS*)**, sin garantía de ningún tipo, expresa ni implícita, y **puede contener errores o bugs** al haber sido creado con ayuda de IA por una persona que no es desarrolladora profesional.
- El autor **no asume ninguna responsabilidad** por daños directos o indirectos, pérdida o corrupción de documentos, fallos de funcionamiento ni por **consecuencias legales, contractuales, regulatorias o de privacidad y protección de datos** derivadas de su instalación o uso.
- Cada usuario es el único responsable de revisar las políticas de privacidad de Google Antigravity / Microsoft 365 y de decidir qué documentos, correos o información procesa o comparte con esta herramienta.
- Este proyecto es independiente y no está afiliado, respaldado ni patrocinado por Google LLC, Microsoft Corporation ni Anthropic PBC.

---

## Créditos y proyectos de referencia

- **[`benjaminfrombe/office-live-mcp`](https://github.com/benjaminfrombe/office-live-mcp)** (MIT License) — Base del servidor MCP local y puente WebSocket/Office.js sobre la que se construye este proyecto.
- **[`GoogleCloudPlatform/gemini-for-microsoft-365`](https://github.com/GoogleCloudPlatform/gemini-for-microsoft-365)** (Apache License 2.0) — Inspiración arquitectónica y de flujos para la integración con **Microsoft Outlook** (`OutlookHostBridge`, lectura segmentada de hilos, redacción contextual y fijado del panel `SupportsPinning`).
- **[`claude-office-skills/skills`](https://github.com/claude-office-skills/skills)** — Inspiración y base comunitaria del catálogo abierto de skills para Office.
