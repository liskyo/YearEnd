@echo off
chcp 65001 >nul
cd /d "%~dp0"
title YearEnd Party Console

echo ==================================================
echo   2026 Year-End Party Console Starting...
echo ==================================================
echo.

where node >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js not found. Please install Node.js first.
    pause
    exit /b 1
)

if not exist "node_modules\vite\bin\vite.js" (
    echo [1/2] Installing dependencies...
    call npm.cmd install
    if errorlevel 1 (
        echo [ERROR] npm install failed.
        pause
        exit /b 1
    )
)

echo [START] Launching http://localhost:5173 ...
echo [TIP] Keep this window open during the event.
echo.

node ".\node_modules\vite\bin\vite.js" --open --port 5173
echo.
echo Server stopped or exited unexpectedly.
pause
