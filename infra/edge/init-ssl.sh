#!/usr/bin/env bash
# Emite los certificados SSL iniciales con Certbot (modo standalone, puerto 80)
# y luego levanta el Nginx de borde y la renovación automática (modo webroot).
set -euo pipefail
cd "$(dirname "$0")"

[ -f .env ] || { echo "Falta infra/edge/.env (copia .env.example)"; exit 1; }
set -a; source .env; set +a
: "${PROD_DOMAIN:?}" "${TEST_DOMAIN:?}" "${CERTBOT_EMAIL:?}"

mkdir -p certbot/conf certbot/www
docker network inspect ringmatch-edge >/dev/null 2>&1 || docker network create ringmatch-edge

staging_arg=""
[ "${CERTBOT_STAGING:-0}" = "1" ] && staging_arg="--staging"

# Certbot standalone necesita el puerto 80 libre.
docker compose stop nginx >/dev/null 2>&1 || true

for domain in "$PROD_DOMAIN" "$TEST_DOMAIN"; do
  if [ -f "certbot/conf/live/$domain/fullchain.pem" ]; then
    echo "Ya existe certificado para $domain, se omite."
    continue
  fi
  echo "==> Solicitando certificado para $domain"
  docker compose run --rm -p 80:80 --entrypoint certbot certbot certonly --standalone \
    $staging_arg --email "$CERTBOT_EMAIL" --agree-tos --no-eff-email -d "$domain"
done

echo "==> Iniciando Nginx de borde y renovación automática"
docker compose up -d
echo "Listo: https://$PROD_DOMAIN y https://$TEST_DOMAIN"
