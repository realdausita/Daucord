@echo off
title Daucord Uninstall
where node >nul 2>nul
if errorlevel 1 (
    echo Node.js not found. Install Node.js LTS from https://nodejs.org
    pause
    exit /b 1
)
node "%~dp0installer\daucord-installer.mjs" uninstall %*
echo.
pause
