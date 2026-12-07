@echo off
setlocal
cd /d "%~dp0"
title ELECTRA - Smart Energy Analytics

echo =============================================
echo          ELECTRA SMART ENERGY ANALYTICS
echo =============================================
echo.

where python >nul 2>nul
if errorlevel 1 (
    echo Python was not found. Install Python 3.11 or 3.12 from https://www.python.org/downloads/
    echo During installation, tick "Add Python to PATH".
    pause
    exit /b 1
)

if not exist ".venv\Scripts\python.exe" (
    echo [1/3] Creating the Python environment...
    python -m venv .venv
    if errorlevel 1 goto failed
)

echo [2/3] Installing / checking required packages...
".venv\Scripts\python.exe" -m pip install --upgrade pip
".venv\Scripts\python.exe" -m pip install -r backend\requirements.txt
if errorlevel 1 goto failed

echo [3/3] Starting ELECTRA...
echo Keep this window open while using the website.
echo Open http://127.0.0.1:8001 in your browser.
echo Press Ctrl+C here to stop the server.
echo.
".venv\Scripts\python.exe" -m uvicorn backend.main:app --host 127.0.0.1 --port 8001
pause
exit /b 0

:failed
echo.
echo Setup failed. Check your internet connection and Python installation.
pause
exit /b 1
