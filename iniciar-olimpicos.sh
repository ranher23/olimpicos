#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

echo "===================================================="
echo "  OLIMPICOS — Inicio rapido en red Wi-Fi local"
echo "===================================================="

if ! command -v node >/dev/null 2>&1; then
  echo "[ERROR] Instala Node.js 20 o 22 LTS desde https://nodejs.org"
  exit 1
fi

if [ ! -d "node_modules" ] || [ ! -d "server/node_modules" ] || [ ! -d "client/node_modules" ]; then
  echo "[1/3] Instalando dependencias por primera vez..."
  npm run install:all
fi

echo "[2/3] Verificando base de datos inicial..."
npm run seed

echo "[3/3] Iniciando servidores..."
npm run dev
