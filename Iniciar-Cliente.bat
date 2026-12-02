@echo off
setlocal
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "tools\start-client.ps1"
if not errorlevel 1 exit /b 0
if not errorlevel 2 (pause & exit /b 1)
cd "PC\Windows\launcher"
if not exist "node_modules\electron\dist\electron.exe" (
  call npm.cmd ci
  if errorlevel 1 (pause & exit /b 1)
)
call npm.cmd start
if errorlevel 1 pause
