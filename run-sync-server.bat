@echo off
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js no esta disponible en PATH.
  pause
  exit /b 1
)

where pnpm >nul 2>nul
if errorlevel 1 (
  echo pnpm no esta disponible en PATH.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo Instalando dependencias del workspace...
  cd /d "%~dp0"
  call pnpm install
  if errorlevel 1 exit /b 1
  cd /d "%~dp0sync-server"
)

echo Iniciando el servidor de sincronizacion en el puerto 8787.
call pnpm start
endlocal
