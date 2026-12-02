@echo off
setlocal
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "tools\build-native.ps1"
if errorlevel 1 (pause & exit /b 1)
cd "PC\Windows\launcher"
call npm.cmd ci
if errorlevel 1 (pause & exit /b 1)
call npm.cmd run package
if errorlevel 1 (pause & exit /b 1)
echo Cliente compilado. Execute Iniciar-Cliente.bat na raiz para abrir a versao publicada.
pause
