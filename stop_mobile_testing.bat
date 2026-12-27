@echo off
setlocal
title Stop Mobile Testing Server

cd /d "%~dp0"

where node >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js is not installed or not on PATH.
    if /I not "%~1"=="--no-pause" pause
    exit /b 1
)

node "%~dp0tools\mobile-manager.js" stop
set "RC=%errorlevel%"

if /I not "%~1"=="--no-pause" pause
exit /b %RC%
