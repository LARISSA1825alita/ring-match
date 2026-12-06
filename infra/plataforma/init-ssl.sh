#!/usr/bin/env bash
# Levanta la plataforma compartida del EC2: MySQL, certificados SSL (Certbot standalone)
# para cada dominio de SITES, Nginx de borde y la renovación automática (webroot).
# Se puede volver a correr al agregar un dominio: solo pide los certificados que faltan.
set -euo pipefail
cd "$(dirname "$0")"

[ -f .env ] || { echo "Falta infra/plataforma/.env (copia .env.example)"; exit 1; }
set -a; source .env; set +a
: "${SITES:?Define SITES}" "${CERTBOT_EMAIL:?Define CERTBOT_EMAIL}"

mkdir -p certbot/conf certbot/www

echo "==> MySQL compartido"
docker compose up -d --wait mysql

staging_arg=""
[ "${CERTBOT_STAGING:-0}" = "1" ] && staging_arg="--staging"

# Certbot standalone necesita el puerto 80 libre.
docker compose stop nginx >/dev/null 2>&1 || true

for site in $SITES; do
  domain=${site%%=*}
  if [ -f "certbot/conf/live/$domain/fullchain.pem" ]; then
    echo "Ya existe certificado para $domain, se omite."
    continue
  fi
  echo "==> Solicitando certificado para $domain"
  docker compose run --rm -p 80:80 --entrypoint certbot certbot certonly --standalone \
    $staging_arg --email "$CERTBOT_EMAIL" --agree-tos --no-eff-email -d "$domain" \
    || echo "AVISO: no se pudo obtener el certificado de $domain (¿el dominio ya apunta a este EC2?)."
done

echo "==> Nginx de borde y renovación automática"
docker compose up -d --force-recreate nginx certbot
docker compose ps
