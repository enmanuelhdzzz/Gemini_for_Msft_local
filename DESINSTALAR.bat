@echo off
title Gemini for Msft - Desinstalador
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\uninstall-portable.ps1" %*
echo.
pause
