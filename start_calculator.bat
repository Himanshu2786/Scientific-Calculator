@echo off
setlocal
title Scientific Calculator 3.0

cd /d "%~dp0"

set "PORT=8080"
set "URL=http://127.0.0.1:%PORT%/index.html"

echo ===================================================
echo   Scientific Calculator 3.0 (.1.0)
echo ===================================================
echo.

where python >nul 2>&1
if %errorlevel%==0 (
    echo Starting local server on %URL% ...
    echo Press Ctrl+C in this window to stop the server.
    echo.
    start "" "%URL%"
    python -m http.server %PORT% --bind 127.0.0.1
    goto :eof
)

where py >nul 2>&1
if %errorlevel%==0 (
    echo Starting local server on %URL% ...
    echo Press Ctrl+C in this window to stop the server.
    echo.
    start "" "%URL%"
    py -3 -m http.server %PORT% --bind 127.0.0.1
    goto :eof
)

where npx >nul 2>&1
if %errorlevel%==0 (
    echo Starting local server via Node on %URL% ...
    echo Press Ctrl+C in this window to stop the server.
    echo.
    start "" "%URL%"
    npx --yes serve -l %PORT% .
    goto :eof
)

echo Python or Node.js was not found. Opening index.html directly...
start "" "%~dp0index.html"
endlocal
