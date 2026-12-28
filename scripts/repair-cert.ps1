param(
  [string]$InstallDir = "C:\Tools\office-live-mcp"
)
$ErrorActionPreference = "Continue"

function Find-NodeExe {
  $cmd = Get-Command node -ErrorAction SilentlyContinue
  if ($cmd -and $cmd.Source -and (Test-Path $cmd.Source)) { return $cmd.Source }
  foreach ($c in @("$env:LOCALAPPDATA\Programs\nodejs\node.exe", "$env:ProgramFiles\nodejs\node.exe")) {
    if (Test-Path $c) { return $c }
  }
  return $null
}

$nodeExe = Find-NodeExe
if (-not $nodeExe) {
  Write-Host "[ERROR] No se encontro Node.js." -ForegroundColor Red
  exit 1
}

$certPem = Join-Path $InstallDir "certs\localhost.pem"
$keyPem = Join-Path $InstallDir "certs\localhost-key.pem"
$genCert = Join-Path $InstallDir "dist\gen-cert.cjs"
$indexCjs = Join-Path $InstallDir "dist\index.cjs"

Write-Host "[1/4] Regenerando certificado TLS local (10 anos)..." -ForegroundColor Cyan
& $nodeExe $genCert $certPem $keyPem --force

Write-Host "[2/4] Confiando certificado en Cert:\CurrentUser\Root..." -ForegroundColor Cyan
certutil.exe -user -addstore Root $certPem

Write-Host "[3/4] Limpiando cache WEF de Microsoft Office..." -ForegroundColor Cyan
$wefCache = Join-Path $env:LOCALAPPDATA "Microsoft\Office\16.0\Wef"
if (Test-Path $wefCache) {
  Get-ChildItem -Path $wefCache -Force -ErrorAction SilentlyContinue | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue
  Write-Host "[OK] Cache WEF limpiada (cierra y reabre Word/Excel para recargar)." -ForegroundColor Green
}

Write-Host "[4/4] Reiniciando puente HTTPS en 127.0.0.1:8791..." -ForegroundColor Cyan
& $nodeExe $indexCjs --stop-daemon 2>&1 | Out-Null
Start-Sleep -Seconds 1
$cmdLine = "`"$nodeExe`" `"$indexCjs`" --http --bridge"
Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{ CommandLine = $cmdLine } | Out-Null
Start-Sleep -Seconds 2
curl.exe -s https://localhost:8791/health
Write-Host "`n[OK] Reparacion terminada." -ForegroundColor Green
