@echo off
rem Stops the local database of this app. It does not touch other programs.
rem Close the window of run.bat to stop the app itself.
cd /d "%~dp0"
call npx prisma dev stop grc
pause
