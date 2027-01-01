param(
  [string]$InstallDir = "C:\Tools\office-live-mcp",
  [switch]$NoStart,
  [switch]$ForceCert
)

$ErrorActionPreference = "Continue"
$PackageRoot = Split-Path -Parent $PSScriptRoot
$CatalogGuid = "{7E3F2A11-93C4-4B5D-8E6F-1A2B3C4D5E6F}"

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  Gemini for Msft v12 - Instalador Portable (100% Local)" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# 1. Locate Node.js (>= 18)
function Find-NodeExe {
  $cmd = Get-Command node -ErrorAction SilentlyContinue
  if ($cmd -and $cmd.Source -and (Test-Path $cmd.Source)) { return $cmd.Source }
  $candidates = @(
    "$env:LOCALAPPDATA\Programs\nodejs\node.exe",
    "$env:ProgramFiles\nodejs\node.exe",
    "${env:ProgramFiles(x86)}\nodejs\node.exe"
  )
  foreach ($c in $candidates) {
    if (Test-Path $c) { return $c }
  }
  return $null
}

function Find-AgyExe {
  $cmd = Get-Command agy -ErrorAction SilentlyContinue
  if ($cmd -and $cmd.Source -and (Test-Path $cmd.Source)) { return $cmd.Source }
  $candidate = "$env:LOCALAPPDATA\agy\bin\agy.exe"
  if (Test-Path $candidate) { return $candidate }
  return $null
}

$nodeExe = Find-NodeExe
if (-not $nodeExe) {
  Write-Host "[ERROR] No se encontro Node.js (v18 o superior)." -ForegroundColor Red
  Write-Host "        Instala Node.js (https://nodejs.org/) o pide a Antigravity que lo instale en %LOCALAPPDATA%\Programs\nodejs." -ForegroundColor Yellow
  exit 1
}
$nodeVerRaw = (& $nodeExe -v 2>&1) -join ""
Write-Host "[OK] Node.js: $nodeVerRaw ($nodeExe)" -ForegroundColor Green

$agyExe = Find-AgyExe
if ($agyExe) {
  Write-Host "[OK] Antigravity CLI (agy): $agyExe" -ForegroundColor Green
} else {
  Write-Host "[AVISO] No se encontro agy.exe en PATH ni en %LOCALAPPDATA%\agy\bin\agy.exe." -ForegroundColor Yellow
  Write-Host "        El puente MCP funcionara desde la app Antigravity, pero el chat embebido en Office requiere instalar Antigravity CLI (agy)." -ForegroundColor Yellow
}

# 2. Copy portable files to InstallDir (if running from extracted ZIP folder)
$normPkg = [System.IO.Path]::GetFullPath($PackageRoot).TrimEnd('\')
$normDst = [System.IO.Path]::GetFullPath($InstallDir).TrimEnd('\')

New-Item -ItemType Directory -Force -Path $normDst | Out-Null
if ($normPkg -ne $normDst) {
  Write-Host "[..] Copiando archivos a $normDst ..."
  foreach ($sub in @("dist", "addin", "server", "scripts")) {
    $srcSub = Join-Path $normPkg $sub
    if (Test-Path $srcSub) {
      New-Item -ItemType Directory -Force -Path (Join-Path $normDst $sub) | Out-Null
      Copy-Item -Path (Join-Path $srcSub "*") -Destination (Join-Path $normDst $sub) -Recurse -Force
    }
  }
  foreach ($file in @("package.json", "tsconfig.json", "INSTALAR.bat", "INICIAR_PUENTE.bat", "DETENER_PUENTE.bat", "REPARAR_CERTIFICADO_OFFICE.bat", "DESINSTALAR.bat", "MANUAL_DE_INSTALACION.md", "MANUAL_DE_USO.md", "PROMPT_PARA_ANTIGRAVITY.txt")) {
    $srcFile = Join-Path $normPkg $file
    if (Test-Path $srcFile) { Copy-Item -Path $srcFile -Destination (Join-Path $normDst $file) -Force }
  }
}
Write-Host "[OK] Archivos instalados en $normDst" -ForegroundColor Green

# 3. Generate and trust 10-year localhost TLS certificate (zero UAC - CurrentUser\Root)
$certDir = Join-Path $normDst "certs"
$certPem = Join-Path $certDir "localhost.pem"
$keyPem = Join-Path $certDir "localhost-key.pem"
$genCertScript = Join-Path $normDst "dist\gen-cert.cjs"

$genArgs = @($genCertScript, $certPem, $keyPem)
if ($ForceCert) { $genArgs += "--force" }
$genOut = (& $nodeExe @genArgs 2>&1) -join "`n"
if ($LASTEXITCODE -ne 0 -or -not (Test-Path $certPem)) {
  Write-Host "[ERROR] Fallo generando el certificado TLS local: $genOut" -ForegroundColor Red
  exit 1
}
Write-Host "[OK] Certificado TLS local listo: $certPem" -ForegroundColor Green

$certTrust = (certutil.exe -user -addstore Root $certPem 2>&1) -join " "
if ($LASTEXITCODE -eq 0) {
  Write-Host "[OK] Certificado confiado en Cert:\CurrentUser\Root (sin UAC)" -ForegroundColor Green
} else {
  Write-Host "[AVISO] certutil devolvio codigo $LASTEXITCODE. Si Windows muestra un dialogo de confirmacion, pulsa Si." -ForegroundColor Yellow
}

# 4. Configure %USERPROFILE%\.office-live-mcp (daemon.env + maintenance.json + attachments dir)
$stateDir = Join-Path $env:USERPROFILE ".office-live-mcp"
$attDir = Join-Path $stateDir "attachments"
New-Item -ItemType Directory -Force -Path $stateDir, $attDir | Out-Null

$daemonEnvPath = Join-Path $stateDir "daemon.env"
"BRIDGE_TLS=1`n" | Set-Content -Path $daemonEnvPath -Encoding ASCII -NoNewline

$maintPath = Join-Path $stateDir "maintenance.json"
if (-not (Test-Path $maintPath)) {
  @{ lastUpdatedAt = (Get-Date).ToUniversalTime().ToString("o"); version = "1.3.0-gemini-for-msft-v12" } |
    ConvertTo-Json | Set-Content -Path $maintPath -Encoding UTF8
}
Write-Host "[OK] Entorno local configurado en $stateDir (BRIDGE_TLS=1)" -ForegroundColor Green

# 5. Sync dist & addin to %LOCALAPPDATA%\office-live-mcp and prune duplicate XMLs
$localRoot = Join-Path $env:LOCALAPPDATA "office-live-mcp"
New-Item -ItemType Directory -Force -Path "$localRoot\dist", "$localRoot\addin" | Out-Null
Copy-Item -Path "$normDst\dist\*" -Destination "$localRoot\dist\" -Recurse -Force
Copy-Item -Path "$normDst\addin\*" -Destination "$localRoot\addin\" -Recurse -Force

$keepXml = @("manifest.powerpoint-https.xml", "manifest.word-https.xml", "manifest.excel-https.xml", "manifest.outlook-https.xml")
Get-ChildItem -Path "$localRoot\addin\*.xml" -File | Where-Object { $keepXml -notcontains $_.Name } | Remove-Item -Force
Write-Host "[OK] Catalogo sincronizado en $localRoot\addin (4 manifiestos limpios: Word, Excel, PowerPoint y Outlook)" -ForegroundColor Green

# 5b. Register Word, Excel & PowerPoint manifests in HKCU WEF\Developer (without wiping existing entries)
$wefDev = "HKCU:\Software\Microsoft\Office\16.0\WEF\Developer"
if (-not (Test-Path $wefDev)) { New-Item -Path $wefDev | Out-Null }
foreach ($xmlName in @("manifest.word-https.xml", "manifest.excel-https.xml", "manifest.powerpoint-https.xml")) {
  $xmlPath = Join-Path "$normDst\addin" $xmlName
  if (Test-Path $xmlPath) {
    Set-ItemProperty -Path $wefDev -Name $xmlPath -Value $xmlPath -Type String -Force
  }
}
Write-Host "[OK] Manifiestos registrados en WEF\Developer (Word, Excel y PowerPoint)" -ForegroundColor Green

# 6. Register Office Shared Folder TrustedCatalog in HKCU (Word, Excel & PowerPoint)
$localAddin = "$localRoot\addin"
$drive = $localAddin.Substring(0, 1)
$restPath = $localAddin.Substring(2)
$uncCatalog = "\\localhost\${drive}$${restPath}"

$regPath = "HKCU:\Software\Microsoft\Office\16.0\WEF\TrustedCatalogs\$CatalogGuid"
New-Item -Path $regPath -Force | Out-Null
New-ItemProperty -Path $regPath -Name "Id" -Value $CatalogGuid -PropertyType String -Force | Out-Null
New-ItemProperty -Path $regPath -Name "Url" -Value $uncCatalog -PropertyType String -Force | Out-Null
New-ItemProperty -Path $regPath -Name "Flags" -Value 1 -PropertyType DWord -Force | Out-Null
Write-Host "[OK] Catalogo de confianza Office registrado: $uncCatalog" -ForegroundColor Green

# 7. Safely update %USERPROFILE%\.gemini\config\mcp_config.json (with backup)
$mcpConfigDir = Join-Path $env:USERPROFILE ".gemini\config"
$mcpConfigPath = Join-Path $mcpConfigDir "mcp_config.json"
New-Item -ItemType Directory -Force -Path $mcpConfigDir | Out-Null

$mcpJson = $null
if (Test-Path $mcpConfigPath) {
  Copy-Item -Path $mcpConfigPath -Destination "$mcpConfigPath.bak" -Force
  try {
    $mcpJson = Get-Content -Path $mcpConfigPath -Raw -Encoding UTF8 | ConvertFrom-Json
  } catch {
    $mcpJson = $null
  }
}
if (-not $mcpJson) {
  $mcpJson = [PSCustomObject]@{ mcpServers = [PSCustomObject]@{} }
}
if (-not ($mcpJson.PSObject.Properties.Name -contains "mcpServers") -or -not $mcpJson.mcpServers) {
  $mcpJson | Add-Member -NotePropertyName "mcpServers" -NotePropertyValue ([PSCustomObject]@{}) -Force
}

$serverEntry = [PSCustomObject]@{
  command = $nodeExe
  args    = @((Join-Path $normDst "dist\index.cjs"))
  env     = [PSCustomObject]@{ BRIDGE_TLS = "1" }
}
$mcpJson.mcpServers | Add-Member -NotePropertyName "office-live-mcp" -NotePropertyValue $serverEntry -Force
$mcpJson | ConvertTo-Json -Depth 10 | Set-Content -Path $mcpConfigPath -Encoding UTF8
Write-Host "[OK] MCP registrado en $mcpConfigPath (copia de seguridad creada si existia)" -ForegroundColor Green

# 8. Safely configure Antigravity CLI permissions (%USERPROFILE%\.gemini\antigravity-cli\settings.json)
$cliDir = Join-Path $env:USERPROFILE ".gemini\antigravity-cli"
$cliSettingsPath = Join-Path $cliDir "settings.json"
New-Item -ItemType Directory -Force -Path $cliDir | Out-Null

$cliObj = $null
if (Test-Path $cliSettingsPath) {
  Copy-Item -Path $cliSettingsPath -Destination "$cliSettingsPath.bak" -Force
  try {
    $cliObj = Get-Content -Path $cliSettingsPath -Raw -Encoding UTF8 | ConvertFrom-Json
  } catch {
    $cliObj = $null
  }
}
if (-not $cliObj) { $cliObj = [PSCustomObject]@{} }
if (-not ($cliObj.PSObject.Properties.Name -contains "permissions") -or -not $cliObj.permissions) {
  $cliObj | Add-Member -NotePropertyName "permissions" -NotePropertyValue ([PSCustomObject]@{ allow = @() }) -Force
}
if (-not ($cliObj.permissions.PSObject.Properties.Name -contains "allow") -or -not $cliObj.permissions.allow) {
  $cliObj.permissions | Add-Member -NotePropertyName "allow" -NotePropertyValue @() -Force
}

$attFwd = $attDir -replace '\\', '/'
$neededPerms = @(
  "mcp(office-live-mcp/*)",
  "read_file($attFwd)",
  "read_file($attDir)"
)
$currentAllow = [System.Collections.ArrayList]@()
foreach ($p in $cliObj.permissions.allow) { [void]$currentAllow.Add($p) }
foreach ($np in $neededPerms) {
  if ($currentAllow -notcontains $np) { [void]$currentAllow.Add($np) }
}
$cliObj.permissions.allow = @($currentAllow)
$cliObj | ConvertTo-Json -Depth 10 | Set-Content -Path $cliSettingsPath -Encoding UTF8
Write-Host "[OK] Permisos scoped de Antigravity CLI actualizados en $cliSettingsPath" -ForegroundColor Green

# 9. Install hidden Windows Startup auto-launcher (GeminiForMsftBridge.vbs)
$startupDir = [Environment]::GetFolderPath("Startup")
$vbsPath = Join-Path $startupDir "GeminiForMsftBridge.vbs"
$indexCjs = Join-Path $normDst "dist\index.cjs"
$vbsContent = "Set WshShell = CreateObject(""WScript.Shell"")`r`nWshShell.Run """"" + $nodeExe + """ """ + $indexCjs + """ --http --bridge"", 0, False`r`n"
$vbsContent | Set-Content -Path $vbsPath -Encoding ASCII -NoNewline
Write-Host "[OK] Auto-arranque silencioso creado en $vbsPath" -ForegroundColor Green

# 10. Start bridge daemon via WMI & verify localhost-only health
if (-not $NoStart) {
  & $nodeExe $indexCjs --stop-daemon 2>&1 | Out-Null
  Start-Sleep -Seconds 1
  $cmdLine = "`"$nodeExe`" `"$indexCjs`" --http --bridge"
  $proc = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{ CommandLine = $cmdLine }
  Start-Sleep -Seconds 2

  Write-Host ""
  Write-Host "=== VERIFICACION EN VIVO ===" -ForegroundColor Cyan
  netstat -ano | Select-String ":8791|:8792" | Select-String "LISTENING"
  $health = (curl.exe -s https://localhost:8791/health) -join "`n"
  Write-Host "HEALTH: $health" -ForegroundColor Green

  $html = (curl.exe -s https://localhost:8791/index.html) -join "`n"
  if ($html -match 'window\.__BRIDGE_TOKEN__\s*=\s*"([^"]+)"') {
    $token = $Matches[1]
    $skillsRaw = (curl.exe -s -H "X-Bridge-Token: $token" https://localhost:8791/agy/skills) -join "`n"
    try {
      $skillsObj = $skillsRaw | ConvertFrom-Json
      Write-Host "SKILLS CARGADAS: $($skillsObj.skills.Count)" -ForegroundColor Green
    } catch {}
  }
}

Write-Host ""
Write-Host "==========================================================" -ForegroundColor Green
Write-Host "  INSTALACION COMPLETADA - Gemini for Msft listo" -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green
Write-Host "Siguiente paso:"
Write-Host "  1. Reinicia Google Antigravity para cargar el servidor MCP."
Write-Host "  2. Word / Excel / PowerPoint -> Inicio -> Complementos -> Carpeta compartida -> Gemini for Msft."
Write-Host "  3. Outlook (Web/Nuevo) -> https://outlook.cloud.microsoft/mail/inclientstore -> Mis complementos -> subir $localRoot\addin\manifest.outlook-https.xml"
