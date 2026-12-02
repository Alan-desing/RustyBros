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

where rustc >nul 2>nul
if errorlevel 1 (
  echo Rust no esta disponible. Instala Rust stable-msvc antes de compilar.
  pause
  exit /b 1
)

where cargo >nul 2>nul
if errorlevel 1 (
  echo Cargo no esta disponible en PATH.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo Instalando dependencias con pnpm...
  call pnpm install
  if errorlevel 1 exit /b 1
)

echo Generando los instaladores de RustyBros...
call pnpm tauri build
if errorlevel 1 (
  echo No se pudo completar la compilacion.
  exit /b 1
)

echo.
echo Instaladores generados en src-tauri\target\release\bundle\
endlocal
