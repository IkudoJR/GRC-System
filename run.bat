@echo off
rem Starts the local database in its own small window, then the app.
rem Press Ctrl+C here to stop the app. stop.bat stops the database.
cd /d "%~dp0"
echo.
start "GRC database" /min cmd /c npm run db:start
call npm run db:wait
if errorlevel 1 (
  pause
  exit /b 1
)
call npm run dev
pause
