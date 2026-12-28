@echo off
title Gemini for Msft - Reparar Certificado y Cache de Office
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\repair-cert.ps1" %*
echo.
pause
