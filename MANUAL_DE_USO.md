# Manual de Uso y Mini-Tutorial — Gemini for Msft v12

**Gemini for Msft** es una alternativa libre y local estilo **Claude for Microsoft 365** y **Gemini for Microsoft 365**, pensada para trabajar directamente desde el panel lateral de **Microsoft Word**, **Microsoft Excel**, **Microsoft PowerPoint** y **Microsoft Outlook** usando tu cuenta de **Google Antigravity** (sin claves de API externas ni costes extra).

---

## 1. Principios de funcionamiento y garantías

- **Edición en vivo y trazable (`Office.js`):** todos los cambios ocurren en memoria sobre el documento o borrador abierto. Puedes deshacer cualquier edición con **`Ctrl + Z`** o revisarla visualmente con el **Control de cambios (*Track Changes*)** nativo de Word antes de guardar.
- **Cero APIs externas:** utiliza exclusivamente los modelos y cuotas incluidos en tu cuenta de **Google Antigravity** (`agy`).
- **Privacidad local verificada:** el puente principal escucha exclusivamente en `127.0.0.1` (`8791` y `8792`) protegido por `X-Bridge-Token`, verificación `Host` anti-DNS Rebinding y saneamiento anti-XSS/SSRF. Si activas la **colaboración P2P**, se abre un puerto HTTPS cifrado independiente (`:8793`) en **modo estrictamente solo lectura** protegido por clave privada o código 2FA de un solo uso.

---

## 2. Cómo funciona en Word, Excel, PowerPoint y Outlook (Tutorial visual)

### Paso 1 — Abrir el panel y empezar con las 103 Skills adaptadas
Abre Word, Excel, PowerPoint u Outlook y pulsa **Gemini for Msft**. El panel detecta automáticamente la aplicación activa y muestra sus **6 skills destacadas**:

![Gemini for Msft en Microsoft Word](./docs/01-word-panel.jpg)

![Gemini for Msft en Microsoft Excel](./docs/02-excel-panel.png)

![Gemini for Msft en Microsoft Outlook](./docs/06-outlook-panel.png)

| Microsoft Word | Microsoft Excel | Microsoft PowerPoint | Microsoft Outlook |
| :--- | :--- | :--- | :--- |
| `/check-doc` (auditar) | `/format-pnl` (P&L ejecutivo) | `/storylining` (narrativa) | `/draft-reply` (borrador de respuesta) |
| `/copy-edit` (estilo) | `/excel-charts` (gráficos) | `/ppt-visual` (diseño visual) | `/summarize-thread` (resumir hilo) |
| `/summarize-contract` (resumen) | `/variance-commentary` (varianzas) | `/pptx-manipulation` (edición) | `/extract-tasks` (extraer tareas) |
| `/flag-issues` (riesgos) | `/audit-ledger` (auditar libro) | `/ai-slides` (crear deck) | `/meeting-brief` (dossier reunión) |
| `/industry-overview` (síntesis) | `/three-statement` (3 estados) | `/dev-slides` (deck técnico) | `/polish-email` (pulir tono) |
| `/storylining` (estructura) | `/cashflow-13w` (tesorería 13s) | `/canva-style` (estilo visual Canva) | `/suspicious-email` (revisar phishing) |

- **Fijar el panel en Outlook:** pulsa el icono de **chincheta** en la esquina superior derecha del panel de Outlook (`SupportsPinning`) para que Gemini for Msft permanezca abierto al cambiar de un correo a otro.
- **Versatilidad total (103 skills + propias):** pulsa **`Explorar las 103 skills y crear propias`** o usa el menú **`+` → Insertar Skill (`/`)** para buscar por categoría o crear y guardar tus propias skills `/mi-skill`.
- **Autocompletado `/` en cualquier parte y Multi-Skill:** puedes combinar varias skills en un mismo prompt, por ejemplo:
  - `/check-doc y además aplica /copy-edit solo al párrafo 3`
  - `/summarize-thread y luego /extract-tasks comparando las fechas con el Word abierto`

---

### Paso 2 — Botón unificado `+` y menciones `@` (`@plugins`, `@personas`, `@archivos`)
En la esquina inferior izquierda del compositor tienes dos botones rápidos:

![Menú unificado + para adjuntar, insertar skills y etiquetar](./docs/07-menu-unificado-plus.png)

1. **Botón `+` (Añadir al mensaje):** reúne en un solo menú *Adjuntar archivo local* (`.md`, PDF, Word, Excel, imágenes), *Insertar Skill (`/`)* y *Etiquetar persona, plugin o archivo (`@`)*.
2. **Botón `@` (o escribir `@` en cualquier parte del mensaje):** abre el autocompletado inteligente con:
   - **Plugins instalados en tu Google Antigravity:** `@Gmail`, `@GoogleDrive`, `@GoogleCalendar`, `@GitHub`, `@Canva`, `@GoogleMaps` (solo aparecen los que tienes instalados). Ejemplo: *«Consulta en `@Gmail` el último correo de facturas y cruza los importes con esta hoja de Excel»*.
   - **Personas y colaboradores:** tu compañero P2P conectado, contactos aprendidos de Outlook y propietarios de *Shared with me*.
   - **Documentos abiertos y compartidos:** otros archivos de Word, Excel, PowerPoint u Outlook abiertos en tu equipo o en el equipo par.

---

### Paso 3 — Elegir versión de Gemini / Claude, ver cuota y Mantenimiento MCP semanal (7 días)
Pulsa el selector de modelo (esquina inferior izquierda) para elegir familia y nivel de razonamiento (*Bajo*, *Medio*, *Alto*, *Muy alto*):

![Selector de modelos, cuota y Mantenimiento MCP](./docs/03-modelos-mantenimiento.png)

- **Cambio real de modelo en vivo:** soporta **Gemini Neon**, **Gemini Carbon**, **Gemini Helium**, **Gemini Hydrogen**, **Orchestrator**, **Claude Opus 5.5** y **Claude Sonnet 5.5**. Cada respuesta muestra al pie una etiqueta con el modelo exacto ejecutado.
- **Ver uso:** muestra tus anillos de cuota restante (**5h limit** y **Weekly limit**) separados entre *Gemini Models* y *Claude and GPT models*.
- **Mantenimiento MCP semanal inteligente (7 días) con control de conflictos:**
  - Muestra exactamente cuántos días y horas llevas sin actualizar y avisa automáticamente a los **7 días**.
  - Al pulsar **Mantenimiento MCP → Actualizar y optimizar en Antigravity**, comprueba si tu versión coincide con el GitHub oficial (`Gemini_for_Msft_local`), integra solo las novedades pendientes sin borrar tus mejoras locales y, **si detecta cualquier conflicto entre tu código local y el de GitHub, se detiene, te explica el conflicto y te pregunta qué prefieres hacer antes de sobrescribir**.

---

### Paso 4 — Permisos totales o parciales, Track Changes e instrucciones persistentes
Pulsa el icono de **escudo** junto al compositor para configurar tu nivel de control:

![Control de permisos, archivos abiertos e instrucciones persistentes](./docs/04-permisos-multiarchivo.png)

1. **Permisos parciales o totales:**
   - **Pedir permiso antes de editar (parcial, por defecto):** muestra cada cambio pendiente (`Enter` = Permitir una vez, `Ctrl + Enter` = Permitir siempre, `Esc` = Denegar) y muestra una **alerta roja de posible pérdida de datos** si una operación va a eliminar contenido.
   - **Aceptar todas las ediciones (total):** aplica los cambios directamente sin preguntar en cada paso.
2. **Trazabilidad en Word (`Control de cambios / Track Changes`):** elige *Preguntar*, *Siempre ON* o *Desactivado* para que todas las modificaciones de Gemini en Word queden registradas en *Revisar → Control de cambios*.
3. **Trabajo entre archivos abiertos:** permite a Gemini leer otros documentos de Word, Excel, PowerPoint u Outlook abiertos en segundo plano, manteniendo bloqueada la escritura al documento activo con aviso si una orden cruza archivos.
4. **Instrucciones persistentes por aplicación:** guarda preferencias permanentes independientes para Word, Excel, PowerPoint y Outlook.

---

### Paso 5 — Historial dual (`Este documento` y `Todas`) + Modo claro / oscuro
- **Historial dual y reutilizable entre apps:** pulsa **Historial** arriba a la derecha para alternar entre **`Este documento`** y **`Todas`** (con títulos editables mediante el icono de lápiz). Puedes retomar en Word o en Outlook una conversación iniciada en Excel sin perder el contexto.
- **Modo claro / Modo oscuro:** interruptor luna/sol sincronizado entre Word, Excel, PowerPoint y Outlook.
- **Selección bidireccional `@Selección` / `@Quote`, citas clicables y dictado por voz:** selecciona texto, celdas o fragmentos de correo (pulsa `+ Fijar` para combinar varias citas), haz clic en `Párrafo #N` o `'Hoja'!C42` para saltar directo a esa ubicación, amplía el cuadro de texto arrastrando su borde superior o dicta con el micrófono (`es-ES`).

---

## 3. Espacio colaborativo (1 clic con Email + 2FA, P2P y Outlook *Shared with me*)

Pulsa el **icono de dos personas** en la barra superior derecha para abrir el espacio colaborativo:

| Vista general del espacio colaborativo | Configuración P2P cifrada y carpetas compartidas |
| :---: | :---: |
| ![Panel de Colaboración P2P y Outlook Shared with me](./docs/05-colaboracion-p2p.png) | ![Configuración de enlace P2P cifrado](./docs/08-colaboracion-p2p-v12.png) |

### 3.1 Conexión rápida en 1 clic (Email + código 2FA de 6 dígitos)
1. En la parte superior de **Enlace P2P**, escribe tu nombre visible y (opcionalmente) el correo de tu compañero, y pulsa **`Crear 2FA`**.
2. Se generan dos piezas de seguridad:
   - Un **código de invitación (`GMSFT1-...`)** con botón **`Enviar por correo ↗`** o **`Copiar invitación`**.
   - Un **código 2FA de 6 dígitos** (caduca en **15 minutos**, **un solo uso**, bloqueo tras **5 intentos fallidos**), que le pasas por voz o mensajería.
3. La otra persona pega la invitación + el código 2FA en **«Tengo una invitación + código 2FA»** y pulsa **`Vincular`**: ambos equipos quedan emparejados bidireccionalmente sin configurar claves ni URLs a mano.

### 3.2 Modo avanzado P2P cifrado (solo lectura) y avisos de PDFs
- Si preferís configuración manual o red distinta (por ejemplo, usando **Tailscale** entre casas), desplegad **Configuración manual avanzada** para gestionar clave `X-Peer-Key` y URL `https://100.x.y.z:8793`.
- Añadid vuestra carpeta compartida de OneDrive en **Carpetas compartidas autorizadas**: todo documento fuera de esas carpetas permanece 100 % privado e invisible.
- Los documentos autorizados abiertos en el equipo amigo aparecen en tu barra **Contexto** como **`Remoto · <Nombre>`** en **modo estrictamente solo lectura** (nunca se sobrescribe nada en el PC amigo).
- Si tu par adjunta un PDF en un documento compartido, te salta un aviso en vivo para cargarlo en 1 clic (o de forma automática).

### 3.3 Outlook / OneDrive *Shared with me* (Microsoft Graph)
En la pestaña **Outlook · Shared with me**:
1. Introduce tu **Client ID** gratuito de aplicación pública de Microsoft Entra ID (guía de 4 pasos integrada, sin secretos) y pulsa **Conectar Outlook / OneDrive**.
2. Introduce el código en `https://microsoft.com/devicelogin` y pulsa **Ya inicié sesión**.
3. Lista y carga en 1 clic tus archivos de *Compartido conmigo* y úsalos como filtro automático para el enlace P2P.

---

## 4. Dónde se guardan tus datos locales

Todos tus archivos y ajustes se almacenan localmente bajo `%USERPROFILE%\.office-live-mcp\`:

| Ruta local | Contenido |
| :--- | :--- |
| `%USERPROFILE%\.office-live-mcp\chats.json` | Historial dual (títulos, mensajes, citas y enlace a documentos). |
| `%USERPROFILE%\.office-live-mcp\attachments\` | Adjuntos locales, sincronizados del par y descargados de OneDrive. |
| `%USERPROFILE%\.office-live-mcp\skills.json` | Tus skills personalizadas (`/mi-skill`). |
| `%USERPROFILE%\.office-live-mcp\instructions.json` | Instrucciones persistentes separadas por Word, Excel, PowerPoint y Outlook. |
| `%USERPROFILE%\.office-live-mcp\contacts.json` | Contactos aprendidos de Outlook para el autocompletado `@`. |
| `%USERPROFILE%\.office-live-mcp\peer-config.json` | Configuración del enlace P2P (clave compartida, URL y carpetas compartidas). |
| `%USERPROFILE%\.office-live-mcp\ms-graph-token.json` | Sesión local de Microsoft Graph (solo si conectas Outlook *Shared with me*). |
| `%USERPROFILE%\.office-live-mcp\maintenance.json` | Contador de la última actualización semanal (7 días). |
| `%USERPROFILE%\.gemini\antigravity\brain\` | Registro interno de sesiones de Google Antigravity. |
