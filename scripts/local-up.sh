#!/usr/bin/env bash
# Levanta RingMatch completo en tu computadora con Docker (MySQL + backend + frontend).
# Uso: ./scripts/local-up.sh   ->   http://localhost:8088 (o el WEB_HOST_PORT de tu .env)
set -euo pipefail
cd "$(dirname "$0")/.."

[ -f .env ] || { cp .env.example .env; echo "Se creó .env a partir de .env.example: revisa las contraseñas."; }

docker network inspect ringmatch-edge >/dev/null 2>&1 || docker network create ringmatch-edge
mkdir -p uploads

docker compose -p ringmatch-local -f docker-compose.yml -f docker-compose.local.yml --env-file .env up -d --build
port=$(grep -E '^WEB_HOST_PORT=' .env | cut -d= -f2 | cut -d' ' -f1)
echo "RingMatch en http://localhost:${port:-8088}"
