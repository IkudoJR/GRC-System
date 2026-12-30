@echo off
rem Deletes all data and loads the demo data again.
cd /d "%~dp0"
echo.
echo  This DELETES all risks, assets, controls, users and archives,
echo  and loads the demo data again.
echo.
set /p CONFIRM="  Type YES to continue: "
if /i not "%CONFIRM%"=="YES" (
  echo  Nothing was changed.
  pause
  exit /b 0
)
start "GRC database" /min cmd /c npm run db:start
call npm run db:wait
call npm run db:push
call npm run seed -- --yes
pause
