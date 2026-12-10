@echo off
chcp 65001 >nul
title Atualizar DMOS - Programa de Ideias
cd /d "%~dp0"
set PYTHONUTF8=1
set PYTHONDONTWRITEBYTECODE=1
"%~dp0python\python.exe" "%~dp0app\dmos_atualizar.py" %*
echo.
pause
