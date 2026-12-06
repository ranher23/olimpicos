@echo off
chcp 65001 >nul
title Olímpicos — Servidor Local Wi-Fi
echo ====================================================
echo   OLIMPICOS — Inicio rapido en red Wi-Fi local
echo ====================================================
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
  echo [ERROR] No se encontro Node.js instalado en esta PC.
  echo Descarga Node.js 20 o 22 LTS desde: https://nodejs.org
  echo Luego vuelve a abrir este archivo.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo [1/3] Instalando dependencias por primera vez...
  call npm run install:all
  if %errorlevel% neq 0 (
    echo [ERROR] Fallo la instalacion de dependencias.
    pause
    exit /b 1
  )
) else if not exist "server\node_modules" (
  echo [1/3] Instalando dependencias del servidor y cliente...
  call npm run install:all
)

echo [2/3] Verificando base de datos inicial...
call npm run seed

echo.
echo [3/3] Iniciando servidores...
echo Si Windows Defender pregunta por acceso a red privada, haz clic en "Permitir acceso".
echo.
call npm run dev
pause
