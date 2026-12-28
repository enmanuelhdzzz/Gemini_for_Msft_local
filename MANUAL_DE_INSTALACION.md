# Manual de Instalación — Gemini for Msft v11 (MCP Local para Office)

> **Arquitectura:** 100 % local en `127.0.0.1` · **Coste adicional:** 0 € (usa tu suscripción activa de Google Antigravity, sin claves de API externas) · **Permisos requeridos:** usuario estándar de Windows (cero UAC / sin administrador).

---

## 1. Requisitos previos

1. **Windows 10 / 11** con **Microsoft Office 365 / 2021 / 2024** de escritorio (Word, Excel y/o PowerPoint).
2. **Google Antigravity** instalado y con sesión iniciada en tu cuenta (suscripción Google AI Pro o superior).
3. **Antigravity CLI (`agy`)** disponible en el equipo (habitualmente en `%LOCALAPPDATA%\agy\bin\agy.exe`).
4. **Node.js v18 o superior** (recomendado v22+). *Si no está instalado, Antigravity puede instalar el ZIP oficial de Node.js en `%LOCALAPPDATA%\Programs\nodejs` sin permisos de administrador.*

---

## 2. Contenido del paquete `Gemini-for-Msft-v11-Portable.zip`

| Archivo / Carpeta | Función |
| :--- | :--- |
| `INSTALAR.bat` | Ejecutable 1-clic que despliega, configura y verifica todo el entorno. |
| `INICIAR_PUENTE.bat` | Inicia o reinicia manualmente el puente local HTTPS (`127.0.0.1:8791`). |
| `DETENER_PUENTE.bat` | Detiene de forma limpia el servicio local en segundo plano. |
| `REPARAR_CERTIFICADO_OFFICE.bat` | Regenera/reconfía el certificado TLS local y limpia la caché WEF de Office. |
| `DESINSTALAR.bat` | Elimina el auto-arranque y el catálogo de Office (conserva tus historiales). |
| `PROMPT_PARA_ANTIGRAVITY.txt` | Prompt maestro listo para pegar en Antigravity para instalación 100 % asistida. |
| `dist/index.cjs` | Ejecutable Node.js autocontenido (servidor MCP + puente HTTPS/WSS + backend `agy`). No requiere `npm install`. |
| `dist/gen-cert.cjs` | Utilidad autocontenida para generar un certificado TLS local único por equipo (validez 10 años). |
| `addin/` | Interfaz completa del panel lateral de Office, iconos de 4 colores y los 3 manifiestos limpios (`manifest-https.xml`, `manifest.word-https.xml`, `manifest.excel-https.xml`). |
| `server/` + `package.json` | Código fuente TypeScript completo por si deseas personalizar o recompilar el proyecto. |
| `scripts/` | Scripts PowerShell portables (`install-portable.ps1`, `repair-cert.ps1`, `uninstall-portable.ps1`). |

> **Privacidad del paquete:** este `.zip` no incluye certificados privados, conversaciones, adjuntos ni datos personales del equipo origen. Cada ordenador genera su propio certificado TLS y almacena sus datos localmente en `%USERPROFILE%\.office-live-mcp\`.

---

## 3. Método A (Recomendado): Instalación automática con Google Antigravity

Esta es la vía más rápida y segura: la IA de Antigravity audita requisitos, instala Node.js/`agy` si faltan, ejecuta el instalador y valida cada servicio en vivo.

1. Guarda `Gemini-for-Msft-v11-Portable.zip` en una carpeta de tu PC (por ejemplo, `Descargas`) y descomprímelo (o pásale la ruta del `.zip` directamente a Antigravity).
2. Abre **Google Antigravity** y pega el siguiente prompt (también incluido en `PROMPT_PARA_ANTIGRAVITY.txt`):

```text
Despliega y configura en mi equipo Windows el complemento local "Gemini for Msft v11"
a partir del paquete `Gemini-for-Msft-v11-Portable.zip` (indica aquí la ruta donde lo guardaste),
siguiendo estrictamente estas reglas:

1. RESTRICCIONES NO NEGOCIABLES:
   - CERO APIs externas y CERO costes adicionales (NO usar claves de Gemini API,
     AI Studio, OpenAI ni Anthropic). Toda la inferencia debe correr exclusivamente
     a través de mi sesión actual de Google Antigravity (`agy`).
   - 100% local en `127.0.0.1` (puertos `8791` HTTPS/WSS y `8792` MCP HTTP interno;
     nunca enlazar a `0.0.0.0`).
   - Sin privilegios de administrador (cero UAC): todo en ámbito de usuario (`HKCU`,
     `Cert:\CurrentUser\Root`, `%LOCALAPPDATA%`, `%USERPROFILE%`).

2. PASOS A EJECUTAR EN ORDEN:
   a) Verifica que existen `node` (v18+) y `agy` (Antigravity CLI).
      - Si falta `node`, descarga el zip oficial de Node.js win-x64 en
        `%LOCALAPPDATA%\Programs\nodejs` y añádelo al `PATH` de usuario (sin UAC).
      - Si falta `agy`, instala Antigravity CLI y comprueba que responde `agy models`.
   b) Descomprime `Gemini-for-Msft-v10-Portable.zip` y ejecuta:
      `powershell.exe -NoProfile -ExecutionPolicy Bypass -File "<ruta>\scripts\install-portable.ps1"`
   c) Verifica en vivo:
      - `netstat -ano` confirmando escucha EXCLUSIVA en `127.0.0.1:8791` y `127.0.0.1:8792`.
      - `https://localhost:8791/health` devuelve `"status":"ok"`.
      - `https://localhost:8791/agy/skills` devuelve las 97 skills integradas.
      - `https://localhost:8791/agy/models` devuelve los modelos de mi suscripción.
   d) Al terminar, entrégame un resumen conciso de verificación e indícame cómo abrir
      el complemento en Word y Excel.
```

3. Cuando Antigravity confirme que todo está en verde, **reinicia Google Antigravity** una vez para que cargue el servidor `office-live-mcp`.

---

## 4. Método B: Instalación manual en 1 clic (sin copiar prompts)

Si ya tienes **Node.js v18+** y **Antigravity CLI (`agy`)** instalados:

1. Descomprime `Gemini-for-Msft-v11-Portable.zip` en una carpeta temporal.
2. Haz doble clic en **`INSTALAR.bat`**.
3. Si Windows muestra una ventana emergente de seguridad preguntando si deseas instalar el certificado autofirmado para `localhost` en tu almacén personal de confianza, pulsa **Sí**.
4. Espera a ver el mensaje verde `INSTALACION COMPLETADA - Gemini for Msft listo`.
5. Reinicia **Google Antigravity**.

### Qué realiza exactamente `install-portable.ps1`

1. **Copia el ejecutable y recursos** a `C:\Tools\office-live-mcp` (ruta personalizable con `-InstallDir`).
2. **Genera un certificado TLS local de 10 años** (`certs\localhost.pem` + `localhost-key.pem`) con SAN para `localhost`, el nombre del equipo, `127.0.0.1` y `::1`, y lo confía en `Cert:\CurrentUser\Root`.
3. **Configura HTTPS obligatorio** escribiendo `BRIDGE_TLS=1` en `%USERPROFILE%\.office-live-mcp\daemon.env`.
4. **Sincroniza el catálogo de complementos** en `%LOCALAPPDATA%\office-live-mcp\addin\` manteniendo únicamente los 3 manifiestos limpios (`manifest-https.xml`, `manifest.word-https.xml`, `manifest.excel-https.xml`) para evitar duplicidades en Office.
5. **Registra el Catálogo de confianza de Office** en `HKCU\Software\Microsoft\Office\16.0\WEF\TrustedCatalogs\{7E3F2A11-93C4-4B5D-8E6F-1A2B3C4D5E6F}` apuntando a `\\localhost\C$\Users\<TU_USUARIO>\AppData\Local\office-live-mcp\addin`.
6. **Registra el servidor MCP** `office-live-mcp` en `%USERPROFILE%\.gemini\config\mcp_config.json` (creando antes una copia de seguridad `mcp_config.json.bak` y respetando cualquier otro servidor MCP que ya tuvieras).
7. **Configura permisos acotados en `agy`** dentro de `%USERPROFILE%\.gemini\antigravity-cli\settings.json`:
   - `mcp(office-live-mcp/*)`
   - `read_file` restringido únicamente a `%USERPROFILE%\.office-live-mcp\attachments`
8. **Crea el auto-arranque silencioso** `GeminiForMsftBridge.vbs` en la carpeta `Inicio` de Windows para que el puente HTTPS esté activo cada vez que enciendas el ordenador sin mostrar ventanas negras de consola.
9. **Inicia el puente en segundo plano** sobre `127.0.0.1:8791` y `127.0.0.1:8792` y verifica `/health` y `/agy/skills`.

---

## 5. Activación del complemento en Microsoft Word, Excel y PowerPoint

La primera vez en cada aplicación de Office:

1. Abre **Microsoft Word** (o **Microsoft Excel** / **PowerPoint**).
2. Ve a la pestaña **Inicio** → **Complementos** (o **Insertar → Mis complementos**).
3. Pulsa en **Más complementos** (o **Ver todo**) y selecciona la pestaña **CARPETA COMPARTIDA** (*Shared Folder*).
4. Selecciona **Gemini for Msft** y pulsa **Agregar**.
5. Aparecerá el botón **Gemini for Msft** con el logotipo de Gemini en la cinta de opciones **Inicio**. Al abrirlo, el estado superior debe cambiar a **Connected** en verde.

---

## 6. Verificación rápida de seguridad y funcionamiento

Puedes comprobar en cualquier momento desde PowerShell:

```powershell
# 1. Confirmar escucha estricta solo en localhost (nunca 0.0.0.0)
netstat -ano | Select-String ":8791|:8792" | Select-String "LISTENING"

# 2. Confirmar estado del puente HTTPS
curl.exe -s https://localhost:8791/health
```

Resultado esperado:
- `127.0.0.1:8791` y `127.0.0.1:8792` en estado `LISTENING`.
- `{"status":"ok", ... "bridge":true, "mcp":true}`.

---

## 7. Solución de problemas frecuentes

| Síntoma | Causa habitual | Solución |
| :--- | :--- | :--- |
| **`ADD-IN ERROR` al abrir el panel en Word/Excel** | El puente HTTPS no está ejecutándose o WebView2 no confía aún en el certificado local. | Ejecuta **`REPARAR_CERTIFICADO_OFFICE.bat`** (cierra antes Word y Excel), acepta confiar en el certificado y vuelve a abrir Office. |
| **No aparece "Carpeta compartida" en Office** | El servicio de compartición administrativa local (`\\localhost\C$`) está desactivado o falta la clave `TrustedCatalogs`. | Vuelve a ejecutar `INSTALAR.bat` o añade manualmente `%LOCALAPPDATA%\office-live-mcp\addin` en *Archivo → Opciones → Centro de confianza → Configuración del Centro de confianza → Catálogos de complementos de confianza* marcando *Mostrar en el menú*. |
| **El panel muestra "Disconnected"** | El proceso del puente se detuvo manualmente. | Ejecuta **`INICIAR_PUENTE.bat`**. |
| **Error al enviar un mensaje (`agy` no encontrado o no autenticado)** | Falta instalar Antigravity CLI o iniciar sesión. | Ejecuta `agy auth status` o `agy login` en PowerShell (o abre Google Antigravity e inicia sesión). |
| **Puerto 8791 ocupado** | Quedó una instancia previa bloqueada. | Ejecuta **`DETENER_PUENTE.bat`** y luego **`INICIAR_PUENTE.bat`**. |

---

## 8. Desinstalación

1. Ejecuta **`DESINSTALAR.bat`** (detiene el puente, elimina el auto-arranque de Windows y quita el catálogo de Office).
2. Si lo deseas, elimina la entrada `office-live-mcp` de `%USERPROFILE%\.gemini\config\mcp_config.json` y borra la carpeta `C:\Tools\office-live-mcp`.
3. Tus conversaciones guardadas en `%USERPROFILE%\.office-live-mcp\chats.json` se conservan intactas por seguridad hasta que decidas borrarlas manualmente.
