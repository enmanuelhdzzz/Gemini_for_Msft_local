param(
  [string]$InstallDir = "C:\Tools\office-live-mcp"
)
$ErrorActionPreference = "Continue"
$CatalogGuid = "{7E3F2A11-93C4-4B5D-8E6F-1A2B3C4D5E6F}"

Write-Host "Deteniendo puente Gemini for Msft..." -ForegroundColor Cyan
$nodeCmd = Get-Command node -ErrorAction SilentlyContinue
$nodeExe = if ($nodeCmd) { $nodeCmd.Source } elseif (Test-Path "$env:LOCALAPPDATA\Programs\nodejs\node.exe") { "$env:LOCALAPPDATA\Programs\nodejs\node.exe" } else { $null }
$indexCjs = Join-Path $InstallDir "dist\index.cjs"
if ($nodeExe -and (Test-Path $indexCjs)) {
  & $nodeExe $indexCjs --stop-daemon 2>&1 | Out-Null
}

$vbsPath = Join-Path ([Environment]::GetFolderPath("Startup")) "GeminiForMsftBridge.vbs"
if (Test-Path $vbsPath) { Remove-Item $vbsPath -Force; Write-Host "[OK] Auto-arranque eliminado." }

$regPath = "HKCU:\Software\Microsoft\Office\16.0\WEF\TrustedCatalogs\$CatalogGuid"
if (Test-Path $regPath) { Remove-Item $regPath -Recurse -Force; Write-Host "[OK] Catalogo de Office eliminado." }

Write-Host "Nota: tus conversaciones guardadas en %USERPROFILE%\.office-live-mcp\chats.json se conservan por seguridad." -ForegroundColor Yellow
Write-Host "Desinstalacion completada." -ForegroundColor Green
