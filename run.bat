@echo off
rem Starts the local database and the app. Press Ctrl+C to stop the app.
cd /d "%~dp0"
echo.
echo  Starting the database...
call npm run db:start
echo.
call npm run dev
pause
