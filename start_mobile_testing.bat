@echo off
setlocal
title Mobile Testing Server

cd /d "%~dp0"

where node >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js is not installed or not on PATH.
    echo Install Node.js LTS from https://nodejs.org/ and retry.
    if /I not "%~1"=="--no-pause" pause
    exit /b 1
)

node "%~dp0tools\mobile-manager.js" start
set "RC=%errorlevel%"

if /I not "%~1"=="--no-pause" pause
exit /b %RC%
