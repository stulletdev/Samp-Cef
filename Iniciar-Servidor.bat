@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (echo Instale o Node.js LTS antes de iniciar. & pause & exit /b 1)
if not exist "GamemodeTest\server\Server\omp-server.exe" (echo Baixe as dependencias com tools\download-dependencies.ps1. & pause & exit /b 1)
powershell -NoProfile -ExecutionPolicy Bypass -File "tools\apply-server-plugin.ps1"
if not exist "GamemodeTest\server\Server\filterscripts\sampcef.amx" (
  powershell -NoProfile -ExecutionPolicy Bypass -File "tools\configure-server.ps1"
  if errorlevel 1 (pause & exit /b 1)
)
start "Samp Cef - Recursos web" /d "%~dp0GamemodeTest\resource-server" cmd /k node server.cjs
pushd "GamemodeTest\server\Server"
omp-server.exe
popd
pause
