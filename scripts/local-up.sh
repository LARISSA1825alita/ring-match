#!/usr/bin/env bash
# Levanta RingMatch en tu computadora igual que en el EC2:
#   1) MySQL de la plataforma compartida (infra/plataforma)
#   2) La base y el usuario de RingMatch dentro de ese MySQL
#   3) Backend + frontend
# Uso: ./scripts/local-up.sh   ->   http://localhost:8088 (o el WEB_HOST_PORT de tu .env)
set -euo pipefail
cd "$(dirname "$0")/.."

[ -f .env ] || { cp .env.example .env; echo "Se creó .env a partir de .env.example: revisa las contraseñas."; }
PLAT=infra/plataforma
if [ ! -f "$PLAT/.env" ]; then
  cat > "$PLAT/.env" <<EOT
MYSQL_ROOT_PASSWORD=$(openssl rand -hex 24)
# En local se usa 3307 para no chocar con otro MySQL de tu computadora
MYSQL_HOST_PORT=3307
SITES=
EOT
  echo "Se creó $PLAT/.env para la plataforma local."
fi

echo "==> MySQL compartido"
docker compose -f "$PLAT/docker-compose.yml" --env-file "$PLAT/.env" up -d --wait mysql
docker network inspect plataforma-web >/dev/null 2>&1 || docker network create plataforma-web

val() { grep -E "^$1=" .env | cut -d= -f2- ; }
echo "==> Base de datos de RingMatch"
docker exec -e BASES="$(val DB_NAME):$(val DB_USER):$(val DB_PASSWORD)" plataforma-mysql \
  /docker-entrypoint-initdb.d/10-bases.sh

mkdir -p uploads
echo "==> RingMatch"
docker compose -p ringmatch-local -f docker-compose.yml -f docker-compose.local.yml --env-file .env \
  up -d --build --remove-orphans
echo "RingMatch en http://localhost:$(val WEB_HOST_PORT || echo 8088)"
