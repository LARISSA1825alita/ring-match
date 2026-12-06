#!/bin/sh
# Genera la configuración HTTPS de todas las apps a partir de la variable SITES:
#   SITES="dominio=contenedor[:puerto] dominio2=contenedor2 ..."
# Un sitio sin certificado se omite (con aviso) para que Nginx arranque aunque falte uno.
set -eu

OUT=/etc/nginx/conf.d/sitios.conf
rm -f /etc/nginx/conf.d/default.conf

{
  cat <<'EOF'
# Archivo generado por 40-sitios.sh: no editar a mano, cambia SITES en infra/plataforma/.env
resolver 127.0.0.11 valid=10s ipv6=off;   # DNS de Docker: arranca aunque un ambiente esté apagado
server_tokens off;
map $http_upgrade $connection_upgrade { default upgrade; '' close; }

# HTTP: validación de Certbot y redirección a HTTPS para cualquier dominio
server {
    listen 80 default_server;
    server_name _;
    location /.well-known/acme-challenge/ { root /var/www/certbot; }
    location / { return 301 https://$host$request_uri; }
}

# HTTPS para dominios sin sitio configurado: se rechaza en vez de mostrar otra app
server {
    listen 443 ssl default_server;
    server_name _;
    ssl_reject_handshake on;
}
EOF

  for site in ${SITES:-}; do
    domain=${site%%=*}
    upstream=${site#*=}
    case "$upstream" in *:*) ;; *) upstream="$upstream:80" ;; esac
    cert=/etc/letsencrypt/live/$domain
    if [ ! -f "$cert/fullchain.pem" ]; then
      echo "40-sitios: sin certificado para $domain, se omite" >&2
      continue
    fi
    cat <<EOF

# $domain -> $upstream
server {
    listen 443 ssl;
    http2 on;
    server_name $domain;
    ssl_certificate     $cert/fullchain.pem;
    ssl_certificate_key $cert/privkey.pem;
    include /etc/nginx/snippets/ssl-common.inc;

    location / {
        set \$upstream http://$upstream;
        proxy_pass \$upstream;
        include /etc/nginx/snippets/proxy-common.inc;
    }
}
EOF
  done
} > "$OUT"

echo "40-sitios: configuración generada en $OUT" >&2
