# Manual de Uso y Guía de Servicio — Gemini for Msft v10

**Gemini for Msft** integra un asistente de IA completo directamente en el panel lateral de **Microsoft Word**, **Microsoft Excel** y **Microsoft PowerPoint**, ejecutando todas las operaciones en memoria mediante `Office.js` sobre un puente 100 % local (`127.0.0.1`) conectado a tu suscripción de **Google Antigravity**.

---

## 1. Principios de funcionamiento y garantías del servicio

- **Edición en vivo y reversible:** todos los cambios se aplican directamente en memoria sobre el documento abierto. Puedes deshacer cualquier modificación con **`Ctrl + Z`** o revisarla visualmente con el **Control de cambios (Track Changes)** nativo de Word antes de guardar en disco.
- **Cero APIs externas y cero costes extra:** el asistente utiliza exclusivamente los modelos y cuotas incluidos en tu sesión autenticada de Google Antigravity (`agy`).
- **Privacidad y almacenamiento local:** el puente solo escucha en `127.0.0.1`. Tus conversaciones, adjuntos, skills personalizadas e instrucciones fijas se guardan en formato JSON legible dentro de `%USERPROFILE%\.office-live-mcp\`.
- **Optimización de contexto:** el agente opera mediante llamadas a herramientas MCP sobre rangos, párrafos, tablas o selecciones concretas en lugar de volcar documentos completos innecesariamente.

---

## 2. Mapa de la interfaz

De arriba abajo, el panel lateral se organiza en cinco zonas:

1. **Barra superior:**
   - **Indicador de estado (`Connected`):** confirma conexión activa con el puente local HTTPS.
   - **Tema claro / oscuro (luna / sol):** cambia toda la interfaz entre blanco y negro y sincroniza tu preferencia entre Word, Excel y PowerPoint.
   - **Archivos conectados (píldora con contador verde):** muestra los archivos abiertos en segundo plano en Office (disponibles para lectura) y los archivos locales adjuntados.
   - **Historial:** abre el historial dual (`Este documento` / `Todas`) con edición inline de títulos.
   - **`+ Nuevo`:** inicia una nueva conversación limpia.
2. **Barra de Contexto (`Contexto (N)`):** siempre visible en la parte superior para ver de un vistazo qué documentos externos están alimentando la conversación:
   - Etiqueta verde **`Abierto`**: otros archivos de Word, Excel o PowerPoint abiertos en ese momento en segundo plano.
   - Etiqueta azul **`Adjunto`**: archivos locales subidos desde tu PC (`.md` de NotebookLM, PDFs, Word, Excel, CSV, imágenes, etc.).
3. **Área de conversación / Pantalla de bienvenida:**
   - Al abrir una conversación nueva, muestra automáticamente las **6 skills destacadas adaptadas a la app abierta** (Word, Excel o PowerPoint).
   - En cada respuesta del asistente verás: las herramientas MCP ejecutadas, **citas clicables** que navegan al documento, botón **Copiar**, botón **Informe para Antigravity** y la **etiqueta del modelo real** que ejecutó ese turno.
4. **Zona de selección activa (`@Selección` / `@Quote`):** aparece automáticamente en cuanto seleccionas texto, párrafos, celdas, tablas, imágenes o rangos de Excel en el documento.
5. **Compositor redimensionable:**
   - **Tirador superior arrastrable:** arrastra arriba o abajo para ampliar el cuadro de escritura cuanto necesites (doble clic para alternar tamaño).
   - **Barra de herramientas inferior:** Adjuntar archivo (clip), Skills (`/`), Dictado por voz (micrófono), Permisos e instrucciones (escudo) y Selector de modelo interactivo.

---

## 3. Selector de modelos, cuotas reales y mantenimiento semanal

### 3.1 Selección real de modelo y esfuerzo
Pulsa el selector de modelo (esquina inferior izquierda del compositor) para elegir familia y nivel de razonamiento (*Bajo*, *Medio*, *Alto*, *Muy alto*):

- **Bloque Gemini Models:** Gemini Neon (por defecto *Bajo*, rápido y económico en cuota), Gemini Carbon, Gemini Helium, Gemini Hydrogen y Orchestrator.
- **Bloque Claude and GPT models:** Claude Opus 5.5 y Claude Sonnet 5.5.

Cada cambio se pasa en vivo mediante `--model` a Antigravity CLI, incluso a mitad de una conversación, consumiendo recursos únicamente del bloque de cuota correspondiente. Puedes comprobar el modelo exacto usado en la etiqueta situada al pie de cada respuesta.

### 3.2 Monitor de cuota (`Ver uso`)
Dentro del selector de modelo → **Ver uso** puedes consultar en vivo tus anillos de cuota restante (**5h limit** y **Weekly limit**) separados por bloque (`Gemini Models` y `Claude and GPT models`), el tiempo hasta el reinicio, los tokens procesados en la sesión y un acceso directo para abrir Google Antigravity.

### 3.3 Mantenimiento y actualización semanal (`Mantenimiento MCP`)
El complemento lleva un contador exacto de **días y horas** desde la última revisión del MCP. Al superar 7 días aparece un aviso discreto recomendando actualizar. Con un clic en **Actualizar y optimizar en Antigravity**, copia al portapapeles un prompt maestro de mantenimiento (sincroniza modelos nuevos, limpia cachés WEF, adjuntos antiguos y logs) y abre Antigravity para que solo tengas que pegar (`Ctrl + V`) y ejecutar.

---

## 4. Sistema de Skills (97 integradas + Multi-Skill + `/` en cualquier parte)

### 4.1 Skills de inicio automáticas por aplicación
Al abrir el panel, las 6 píldoras iniciales se adaptan automáticamente a la aplicación en la que trabajas:

| Microsoft Word | Microsoft Excel | Microsoft PowerPoint |
| :--- | :--- | :--- |
| `/check-doc` (auditar documento) | `/format-pnl` (formatear P&L ejecutivo) | `/storylining` (narrativa) |
| `/copy-edit` (corrección de estilo) | `/excel-charts` (crear gráficos ejecutivos) | `/ppt-visual` (diseño visual) |
| `/summarize-contract` (resumen ejecutivo) | `/variance-commentary` (Presupuesto vs Real) | `/pptx-manipulation` (edición) |
| `/flag-issues` (problemas y riesgos) | `/audit-ledger` (auditar libro y errores) | `/ai-slides` (crear deck) |
| `/industry-overview` (síntesis sectorial) | `/three-statement` (3 estados + cuadres) | `/dev-slides` (deck técnico) |
| `/storylining` (estructura narrativa) | `/cashflow-13w` (tesorería 13 semanas) | `/md-slides` (Markdown a slides) |

Además dispones de **97 skills integradas** organizadas en 14 categorías (Documentos, Hojas de cálculo, Presentaciones, Finanzas, Legal y contratos, PDF y extracción, Investigación, Comunicación, RRHH, Ventas y marketing, Visualización, Plantillas y conversión, Flujos y MCP), incluyendo `/work-comments`, `/opex-review` y `/explain-formulas`.

### 4.2 Autocompletado `/` en cualquier punto del prompt y combinación Multi-Skill
No hace falta escribir una skill solo al principio del mensaje:
- Escribe **`/`** en **cualquier lugar** de la frase (después de un espacio o puntuación; no se activa con URLs ni fechas) para abrir el autocompletado instantáneo.
- Filtra escribiendo parte del nombre o tema, muévete con `↑`/`↓` y pulsa **`Enter`**, **`Tab`** o clic para insertar el comando en el cursor sin enviar todavía el mensaje.
- **Combina varias skills en una sola instrucción**, por ejemplo:
  > `/check-doc y además aplica /copy-edit únicamente al párrafo 3`
  > `/audit-ledger en la hoja Datos y luego /variance-commentary en el resumen`
- Una barra sobre el cuadro de texto confirmará en tiempo real todas las skills detectadas (`Skills activas (2): ...`), y el modelo ejecutará todas respetando el alcance exacto indicado para cada una.

### 4.3 Crear tus propias skills
Pulsa el botón **`/` → Gestionar** (o el enlace inferior de la pantalla inicial) para buscar entre las 97 skills o crear tus propias `/mi-skill` personalizadas (guardadas en `%USERPROFILE%\.office-live-mcp\skills.json`). También puedes escribir una idea breve y pulsar **Redactar borrador** para que Gemini formule el prompt reutilizable por ti.

---

## 5. Interacción bidireccional con el documento

### 5.1 Selección en vivo (`@Selección` y `@Quote`)
En cuanto seleccionas cualquier elemento en el documento, el panel lo detecta en vivo:
- **En Word:** carácter, palabra, fragmento, párrafo completo, celda de tabla o imagen (incluyendo dimensiones y tipografía actual).
- **En Excel:** celda con su valor y fórmula (`12450 (=SUM(B2:B10))`) o rango completo con pestaña, dimensiones y fórmulas.

Pulsa **`+ Fijar`** para congelar esa cita como `@Quote 1`, seleccionar otra zona y combinar varias citas en una misma orden (por ejemplo: *«Compara @Quote 1 con @Selección y unifica el tono»*). Pulsa `×` si prefieres ignorar la selección actual en ese mensaje.

### 5.2 Citas clicables que navegan al documento
Cuando Gemini cita una ubicación exacta en su respuesta:
- En Word: **`Párrafo #N`** → al hacer clic, Word selecciona y desplaza la vista directamente a ese párrafo.
- En Excel: **`Hoja1!C42`** o **`'P&L 2026'!B12:E20`** → al hacer clic, Excel activa esa pestaña y selecciona el rango exacto.

---

## 6. Seguridad de edición, Control de cambios y trabajo multiarchivo

Abre el menú del **icono de escudo** junto al compositor para configurar:

1. **Política de edición:**
   - **Pedir permiso antes de editar (por defecto):** antes de ejecutar cualquier modificación en tu documento, aparece un diálogo listando las operaciones pendientes con atajos de teclado (`Enter` = Permitir una vez, `Ctrl + Enter` = Permitir siempre, `Esc` = Denegar).
   - **Aceptar todas las ediciones:** aplica cambios normales sin interrupción.
2. **Alerta roja de pérdida de datos (`Posible pérdida de datos`):** si cualquier operación implica borrar párrafos, filas, columnas, tablas, hojas, imágenes o limpiar rangos, el diálogo muestra siempre un recuadro rojo de advertencia y solicita confirmación explícita.
3. **Control de cambios nativo en Word (Track Changes):** puedes elegir *Preguntar*, *Siempre ON* o *Desactivado* para que todas las ediciones en Word queden marcadas en *Revisar → Control de cambios* y puedas aceptarlas o rechazarlas una a una.
4. **Trabajo entre archivos abiertos (`Trabajar entre archivos abiertos`):**
   - Permite a Gemini **leer** otros libros de Excel o documentos de Word que tengas abiertos en segundo plano (por ejemplo, leer cifras de un Excel y redactar el resumen en tu Word).
   - **Bloqueo de seguridad de escritura:** por diseño solo edita el documento activo donde estás chateando. Si una operación intentara modificar otro archivo abierto, aparece un **aviso multiarchivo** solicitando autorización expresa.
5. **Instrucciones persistentes por aplicación:** guarda reglas fijas separadas para Word, Excel y PowerPoint (por ejemplo: *«Usa español neutro, citas APA 7 e interlineado 1.5»* en Word, o *«Separador de miles, moneda EUR, entradas en azul y fórmulas en negro»* en Excel). Se aplican automáticamente en todas las conversaciones de esa app.

---

## 7. Documentos de contexto, historial dual y dictado

### 7.1 Adjuntar archivos de contexto
Arrastra y suelta archivos sobre el panel lateral o pulsa **`+ Añadir`** / icono de clip (hasta 25 MB por archivo):
- Compatible con `.md` (por ejemplo, notas exportadas de NotebookLM), `.pdf`, `.docx`, `.xlsx`, `.csv`, `.txt`, `.json`, `.tex`, `.bib` e imágenes (`.png`, `.jpg`, `.webp`).
- Los archivos adjuntos permanecen activos durante toda la conversación y aparecen en la barra superior **Contexto (N)**. Si adjuntas una imagen, puedes pedir a Gemini que la inserte directamente en tu documento de Word.

### 7.2 Historial dual (`Este documento` y `Todas`) + títulos editables
- **`Este documento`:** filtra solo las conversaciones asociadas al archivo que tienes abierto. Además, al reabrir un documento guardado con el que ya trabajaste, aparecerá un banner superior para **Continuar** esa conversación en un clic.
- **`Todas`:** muestra tu historial completo de Word, Excel y PowerPoint con etiqueta de app y nombre de archivo.
- **Renombrar conversaciones:** pulsa el icono de lápiz en cualquier fila del historial para darle un título descriptivo (`Enter` guarda, `Esc` cancela).

### 7.3 Dictado por voz
Pulsa el icono de **micrófono** en la barra del compositor para dictar tu mensaje en español (`es-ES`). Si el motor WebView2 de tu instalación de Office bloquea el micrófono, puedes usar directamente el dictado nativo de Windows (**`Win + H`**) sobre el cuadro de texto.

---

## 8. Dónde consultar y respaldar tus datos locales

Todos tus datos permanecen exclusivamente en tu equipo bajo `%USERPROFILE%\.office-live-mcp\`:

| Ruta local | Contenido |
| :--- | :--- |
| `%USERPROFILE%\.office-live-mcp\chats.json` | Historial completo de conversaciones, títulos, citas y enlaces a documentos. |
| `%USERPROFILE%\.office-live-mcp\attachments\` | Copias locales de los archivos adjuntados a tus chats. |
| `%USERPROFILE%\.office-live-mcp\skills.json` | Tus skills personalizadas (`/mi-skill`). |
| `%USERPROFILE%\.office-live-mcp\instructions.json` | Instrucciones persistentes separadas por Word, Excel y PowerPoint. |
| `%USERPROFILE%\.office-live-mcp\maintenance.json` | Fecha de la última actualización/mantenimiento semanal del MCP. |
| `%USERPROFILE%\.gemini\antigravity\brain\` | Registro interno de sesiones del motor Antigravity. |
