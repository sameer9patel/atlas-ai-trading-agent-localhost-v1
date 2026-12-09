@echo off
title Atlas AI Terminal 3.0 - IND (Port 8002)
cd /d "%~dp0"

echo ======================================================
echo       Starting Atlas AI Trading Terminal 3.0 (IND)...
echo ======================================================
echo Local PC URL:     http://127.0.0.1:8002
echo Mobile Phone URL:  http://192.168.31.95:8002
echo (Ensure your mobile is connected to the same Wi-Fi)
echo ======================================================
echo.

:: Launch browser in background once server initializes
start "" cmd /c "timeout /t 2 /nobreak >nul & start http://127.0.0.1:8002"

:: Start FastAPI / Uvicorn server listening on all network interfaces
".venv\Scripts\python.exe" -m uvicorn app:app --host 0.0.0.0 --port 8002

if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ERROR] Server encountered an error.
    pause
)
