@echo off
title Seerr - APK builder
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0build-apk.ps1"
echo.
echo Press any key to close this window.
pause >nul
