@echo off
title Instalador Gemini for Msft v10 (100%% Local)
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\install-portable.ps1" %*
echo.
pause
