@echo off
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js no esta instalado o no esta disponible en PATH.
  pause
  exit /b 1
)

where pnpm >nul 2>nul
if errorlevel 1 (
  echo pnpm no esta instalado o no esta disponible en PATH.
  pause
  exit /b 1
)

where rustc >nul 2>nul
if errorlevel 1 (
  echo Rust no esta instalado. Instala Rust con la toolchain stable-msvc.
  echo https://www.rust-lang.org/tools/install
  pause
  exit /b 1
)

where cargo >nul 2>nul
if errorlevel 1 (
  echo Cargo no esta disponible. Revisa la instalacion de Rust.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo Instalando dependencias con pnpm...
  call pnpm install
  if errorlevel 1 exit /b 1
)

where ffmpeg >nul 2>nul
if errorlevel 1 echo Aviso: FFmpeg no esta en PATH. La importacion de videos funciona, pero los efectos y exportacion necesitan FFmpeg.
where ffprobe >nul 2>nul
if errorlevel 1 echo Aviso: FFprobe no esta en PATH. La lectura de metadatos requiere FFprobe.

echo Iniciando RustyBros con Tauri...
call pnpm tauri dev
endlocal
