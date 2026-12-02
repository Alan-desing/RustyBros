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
  echo Instalando dependencias con pnpm...
  call pnpm install
  if errorlevel 1 exit /b 1
)

echo Iniciando la vista previa web en http://127.0.0.1:5173
echo Para detenerla, presiona Ctrl+C.
call pnpm dev
endlocal
