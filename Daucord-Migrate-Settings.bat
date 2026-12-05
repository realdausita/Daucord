@echo off
title Daucord Settings Migration
where node >nul 2>nul
if errorlevel 1 (
    echo Node.js not found. Install Node.js LTS from https://nodejs.org
    pause
    exit /b 1
)
node "%~dp0installer\migrate-equicord.mjs" %*
echo.
pause
