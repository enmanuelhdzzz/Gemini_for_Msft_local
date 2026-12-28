@echo off
title Gemini for Msft - Iniciar Puente Local HTTPS
setlocal
set "BASE=%~dp0"
if exist "C:\Tools\office-live-mcp\dist\index.cjs" set "BASE=C:\Tools\office-live-mcp\"
set "NODE_EXE="
for %%P in (node.exe) do set "NODE_EXE=%%~$PATH:P"
if "%NODE_EXE%"=="" if exist "%LOCALAPPDATA%\Programs\nodejs\node.exe" set "NODE_EXE=%LOCALAPPDATA%\Programs\nodejs\node.exe"
if "%NODE_EXE%"=="" if exist "%ProgramFiles%\nodejs\node.exe" set "NODE_EXE=%ProgramFiles%\nodejs\node.exe"
if "%NODE_EXE%"=="" (
  echo [ERROR] No se encontro Node.js en este equipo.
  pause
  exit /b 1
)
set "BRIDGE_TLS=1"
echo Reiniciando puente HTTPS Gemini for Msft en https://127.0.0.1:8791 ...
"%NODE_EXE%" "%BASE%dist\index.cjs" --stop-daemon >nul 2>&1
timeout /t 1 /nobreak >nul
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "$c = '\"%NODE_EXE%\" \"%BASE%dist\index.cjs\" --http --bridge'; Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{ CommandLine = $c } | Out-Null; Start-Sleep -Seconds 2; Write-Host (curl.exe -s https://localhost:8791/health)"
echo.
echo Listo. Puedes cerrar esta ventana y abrir Word o Excel.
pause
