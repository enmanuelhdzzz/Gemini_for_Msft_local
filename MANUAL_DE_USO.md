# Manual de Uso y Mini-Tutorial — Gemini for Msft v11

**Gemini for Msft** es una alternativa libre y local estilo **Claude for Microsoft 365**, pensada para trabajar directamente desde el panel lateral de **Microsoft Word**, **Microsoft Excel** y **Microsoft PowerPoint** usando tu cuenta de **Google Antigravity** (sin claves de API externas ni costes extra).

---

## 1. Principios de funcionamiento y garantías

- **Edición en vivo y trazable (`Office.js`):** todos los cambios ocurren en memoria sobre el documento abierto. Puedes deshacer cualquier edición con **`Ctrl + Z`** o revisarla visualmente con el **Control de cambios (*Track Changes*)** nativo de Word antes de guardar.
- **Cero APIs externas:** utiliza exclusivamente los modelos y cuotas incluidos en tu cuenta de **Google Antigravity** (`agy`).
- **Privacidad local por defecto:** el puente principal escucha únicamente en `127.0.0.1` (`8791` y `8792`). Si activas la **colaboración P2P**, se abre un puerto HTTPS cifrado independiente (`:8793`) en **modo estrictamente solo lectura** protegido por clave privada compartida.

---

## 2. Cómo funciona en Word, Excel y PowerPoint (Tutorial visual)

### Paso 1 — Abrir el panel y empezar con las 97 Skills adaptadas
Abre Word, Excel o PowerPoint y pulsa **Gemini for Msft** en la pestaña **Inicio**. El panel detecta automáticamente la aplicación y muestra sus **6 skills destacadas**:

![Gemini for Msft en Microsoft Word](./docs/01-word-panel.jpg)

![Gemini for Msft en Microsoft Excel](./docs/02-excel-panel.png)

| Microsoft Word | Microsoft Excel | Microsoft PowerPoint |
| :--- | :--- | :--- |
| `/check-doc` (auditar documento) | `/format-pnl` (formatear P&L ejecutivo) | `/storylining` (narrativa) |
| `/copy-edit` (corrección de estilo) | `/excel-charts` (crear gráficos ejecutivos) | `/ppt-visual` (diseño visual) |
| `/summarize-contract` (resumen ejecutivo) | `/variance-commentary` (Presupuesto vs Real) | `/pptx-manipulation` (edición) |
| `/flag-issues` (problemas y riesgos) | `/audit-ledger` (auditar libro y errores) | `/ai-slides` (crear deck) |
| `/industry-overview` (síntesis sectorial) | `/three-statement` (3 estados + cuadres) | `/dev-slides` (deck técnico) |
| `/storylining` (estructura narrativa) | `/cashflow-13w` (tesorería 13 semanas) | `/md-slides` (Markdown a slides) |

- **Versatilidad total (97 skills de GitHub + propias):** pulsa **`Explorar las 97 skills y crear propias`** o el botón **`/`** para acceder a las 14 categorías (Documentos, Hojas de cálculo, Presentaciones, Finanzas, Legal y contratos, PDF y extracción, Investigación, Comunicación, RRHH, Ventas, Visualización, Plantillas y Flujos) e incluso redactar y guardar tus propias skills `/mi-skill`.
- **Autocompletado `/` en cualquier parte y Multi-Skill:** puedes escribir `/` en medio de cualquier frase y combinar varias skills en un mismo prompt, por ejemplo:
  - `/check-doc y además aplica /copy-edit solo al párrafo 3`
  - `/audit-ledger en Datos y luego /variance-commentary en el resumen`

---

### Paso 2 — Elegir versión de Gemini / Claude, ver cuota y mantener el MCP al día (cada 7 días)
Pulsa el selector de modelo (esquina inferior izquierda) para elegir familia y nivel de razonamiento (*Bajo*, *Medio*, *Alto*, *Muy alto*):

![Selector de modelos, cuota y Mantenimiento MCP](./docs/03-modelos-mantenimiento.png)

- **Cambio real de modelo en vivo:** soporta **Gemini Neon**, **Gemini Carbon**, **Gemini Helium**, **Gemini Hydrogen**, **Orchestrator**, **Claude Opus 5.5** y **Claude Sonnet 5.5**. Cada respuesta muestra al pie una etiqueta con el modelo exacto ejecutado.
- **Ver uso:** muestra tus anillos de cuota restante (**5h limit** y **Weekly limit**) separados entre *Gemini Models* y *Claude and GPT models*.
- **Mantenimiento MCP semanal automático (7 días):**
  - El panel cuenta en vivo cuántos días y horas llevas sin actualizar (ej. `Hace 2 d 7 h`).
  - Al superar **7 días**, aparece un aviso automático recomendando actualizar.
  - Al pulsar **Mantenimiento MCP → Actualizar y optimizar en Antigravity**, copia automáticamente el prompt maestro de actualización y abre Google Antigravity para sincronizar nuevos modelos, formatos y limpiar cachés antiguas.

---

### Paso 3 — Permisos totales o parciales, Track Changes e instrucciones persistentes
Pulsa el icono de **escudo** junto al compositor para configurar tu nivel de control:

![Control de permisos, archivos abiertos e instrucciones persistentes](./docs/04-permisos-multiarchivo.png)

1. **Permisos parciales o totales:**
   - **Pedir permiso antes de editar (parcial, por defecto):** antes de tocar el documento, te muestra cada cambio pendiente (`Enter` = Permitir una vez, `Ctrl + Enter` = Permitir siempre, `Esc` = Denegar) y muestra una **alerta roja de posible pérdida de datos** si una operación va a eliminar contenido.
   - **Aceptar todas las ediciones (total):** aplica los cambios directamente sin preguntar en cada paso.
2. **Trazabilidad en Word (`Control de cambios / Track Changes`):** elige *Preguntar*, *Siempre ON* o *Desactivado* para que todas las modificaciones de Gemini en Word queden registradas en *Revisar → Control de cambios* y puedas aceptarlas o rechazarlas una por una.
3. **Trabajo entre archivos abiertos:** permite a Gemini leer otros documentos de Word o libros de Excel abiertos en segundo plano (puedes ver en la captura `Gemini for Word · 1 abierto` y `Gemini for Excel · 1 abierto`), manteniendo bloqueada la escritura al documento activo con aviso si una orden cruza archivos.
4. **Instrucciones persistentes por aplicación:** guarda preferencias permanentes distintas para Word, Excel y PowerPoint (ej. normas APA 7 en Word o entradas en azul / fórmulas en negro en Excel).

---

### Paso 4 — Historial dual (`Este documento` y `Todas`) + Modo claro / oscuro
- **Historial dual y reutilizable entre Word y Excel:** pulsa **Historial** en la barra superior para cambiar entre:
  - **`Este documento`:** solo las conversaciones vinculadas al archivo abierto (y banner automático de *Continuar* al reabrir un archivo guardado).
  - **`Todas`:** todas tus conversaciones de Word, Excel y PowerPoint con **títulos editables** (icono de lápiz). Así puedes abrir en Word una conversación que empezaste en un Excel (y viceversa) para aprovechar el mismo contexto y conclusiones sin repetir prompts.
- **Modo claro / Modo oscuro:** pulsa el icono de **luna / sol** en la barra superior para alternar toda la interfaz entre blanco y negro de forma sincronizada entre Word, Excel y PowerPoint.

---

### Paso 5 — Selección bidireccional `@Selección`, citas clicables y adjuntos
- **Selección en vivo (`@Selección` / `@Quote`):** selecciona texto, párrafos, celdas, tablas, imágenes o rangos/fórmulas de Excel para que aparezcan en el compositor. Pulsa **`+ Fijar`** si quieres combinar varias citas en un solo prompt.
- **Citas clicables:** haz clic sobre `Párrafo #N` (Word) o `'Hoja'!C42` (Excel) en las respuestas para navegar directamente a ese punto.
- **Adjuntos y barra `Contexto (N)`:** arrastra `.md` (por ejemplo, de NotebookLM), PDFs, Word, Excel, CSV o imágenes; permanecen visibles arriba diferenciados como **`Abierto`**, **`Remoto`** o **`Adjunto`**.
- **Compositor ampliable y voz:** arrastra la barra superior del cuadro de texto para ampliarlo o usa el micrófono (`es-ES` / `Win + H`).

---

## 3. Espacio colaborativo (P2P cifrado + Outlook *Shared with me*)

Pulsa el **icono de dos personas** en la barra superior derecha para abrir el espacio colaborativo y trabajar en equipo **sin tener que enviarse versiones y PDFs por correo o WhatsApp**:

![Panel de Colaboración P2P y Outlook Shared with me](./docs/05-colaboracion-p2p.png)

### 3.1 Enlace P2P cifrado y en modo solo lectura (sin sobrescribir nunca al equipo amigo)
1. **Conexión privada entre equipos:** si estáis en la misma Wi-Fi usad la IP local mostrada en *Tus direcciones P2P*; si estáis en casas distintas, conectad los dos PCs gratis con **Tailscale** (cifrado WireGuard, sin abrir puertos en el router).
2. **Clave privada compartida:** activa **Activar enlace P2P (HTTPS :8793)**, pulsa **Generar** y **Copiar**, y comparte esa clave junto con tu URL (`https://100.x.y.z:8793`) con la otra persona. Ambos introducís la misma clave y la URL del otro equipo.
3. **Filtro estricto de carpetas compartidas:** añade en **Carpetas compartidas autorizadas** vuestra carpeta compartida de OneDrive (añadida en Windows con *«Agregar acceso directo a Mis archivos»*). Todo documento fuera de esas carpetas permanece 100 % privado e invisible. También puedes alternar **Compartido / Privado** archivo por archivo dentro de *Archivos conectados*.
4. **Sacar datos de los Excel/Word abiertos del otro sin abrirlos tú:** los documentos autorizados abiertos en el equipo amigo aparecen en tu barra **Contexto** como **`Remoto · <Nombre>`** y se suman al contador total. Al pulsar uno, tu Gemini obtiene una instantánea en **modo estrictamente solo lectura** (nunca puede escribir ni sobrescribir nada en el PC de la otra persona).
5. **Avisos en tiempo real cuando el par adjunta un PDF:** si tu compañero adjunta un PDF en un documento compartido, te salta un banner en vivo indicando **quién adjuntó qué PDF y en qué documento**, con botón **`+ Añadir`** (o sincronización automática).
6. **Cuentas independientes:** cada persona usa su propia cuenta y cuota de Google Antigravity.

### 3.2 Outlook / OneDrive *Shared with me* (Microsoft Graph)
En la pestaña **Outlook · Shared with me**:
1. Introduce tu **Client ID** gratuito de aplicación pública de Microsoft Entra ID (guía de 4 pasos integrada en el panel, sin secretos) y pulsa **Conectar Outlook / OneDrive**.
2. Introduce el código en `https://microsoft.com/devicelogin` y pulsa **Ya inicié sesión**.
3. Verás tu lista real de **Compartido conmigo**, podrás pulsar **`+ Cargar`** para traer cualquier archivo al chat sin abrirlo y usar esa lista como filtro automático para tu enlace P2P.

---

## 4. Dónde se guardan tus datos locales

Todos tus archivos y ajustes se almacenan en local bajo `%USERPROFILE%\.office-live-mcp\`:

| Ruta local | Contenido |
| :--- | :--- |
| `%USERPROFILE%\.office-live-mcp\chats.json` | Historial dual (títulos, mensajes, citas y enlace a documentos). |
| `%USERPROFILE%\.office-live-mcp\attachments\` | Adjuntos locales, sincronizados del par y descargados de OneDrive. |
| `%USERPROFILE%\.office-live-mcp\skills.json` | Tus skills personalizadas (`/mi-skill`). |
| `%USERPROFILE%\.office-live-mcp\instructions.json` | Instrucciones persistentes separadas por Word, Excel y PowerPoint. |
| `%USERPROFILE%\.office-live-mcp\peer-config.json` | Configuración del enlace P2P (clave compartida, URL y carpetas compartidas). |
| `%USERPROFILE%\.office-live-mcp\ms-graph-token.json` | Sesión local de Microsoft Graph (solo si conectas Outlook *Shared with me*). |
| `%USERPROFILE%\.office-live-mcp\maintenance.json` | Contador de la última actualización semanal (7 días). |
| `%USERPROFILE%\.gemini\antigravity\brain\` | Registro interno de sesiones de Google Antigravity. |
