@echo off
title Gemini for Msft - Detener Puente Local
setlocal
set "BASE=%~dp0"
if exist "C:\Tools\office-live-mcp\dist\index.cjs" set "BASE=C:\Tools\office-live-mcp\"
set "NODE_EXE="
for %%P in (node.exe) do set "NODE_EXE=%%~$PATH:P"
if "%NODE_EXE%"=="" if exist "%LOCALAPPDATA%\Programs\nodejs\node.exe" set "NODE_EXE=%LOCALAPPDATA%\Programs\nodejs\node.exe"
if "%NODE_EXE%"=="" if exist "%ProgramFiles%\nodejs\node.exe" set "NODE_EXE=%ProgramFiles%\nodejs\node.exe"
if "%NODE_EXE%"=="" (
  echo [ERROR] No se encontro Node.js.
  pause
  exit /b 1
)
"%NODE_EXE%" "%BASE%dist\index.cjs" --stop-daemon
echo Puente detenido.
pause
