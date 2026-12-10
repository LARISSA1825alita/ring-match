#!/bin/sh
# Genera la configuración HTTPS de todas las apps a partir de dos variables:
#   SITES="dominio=contenedor[:puerto] ..."           una app ocupa todo el dominio
#   ROUTES="dominio/ruta=contenedor[:puerto] ..."     varias apps en un dominio, cada una bajo su ruta
# En ROUTES el prefijo se quita antes de llegar al contenedor (/ringmatch-test/ringmatch/api/x -> /api/x),
# así que el frontend debe compilarse con esa ruta como base (VITE_BASE).
# Si un dominio solo tiene ROUTES, la raíz redirige a la primera ruta.
# Un dominio sin certificado se omite (con aviso) para que Nginx arranque aunque falte uno.
set -eu

OUT=/etc/nginx/conf.d/sitios.conf
rm -f /etc/nginx/conf.d/default.conf

con_puerto() { case "$1" in *:*) echo "$1" ;; *) echo "$1:80" ;; esac; }

# Dominios únicos de SITES y ROUTES, en orden de aparición
dominios=""
for item in ${SITES:-} ${ROUTES:-}; do
  d=${item%%=*}; d=${d%%/*}
  case " $dominios " in *" $d "*) ;; *) dominios="$dominios $d" ;; esac
done

{
  cat <<'EOF'
# Archivo generado por 40-sitios.sh: no editar a mano, cambia SITES/ROUTES en infra/plataforma/.env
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

  for domain in $dominios; do
    cert=/etc/letsencrypt/live/$domain
    if [ ! -f "$cert/fullchain.pem" ]; then
      echo "40-sitios: sin certificado para $domain, se omite" >&2
      continue
    fi
    cat <<EOF

# ===== $domain
server {
    listen 443 ssl;
    http2 on;
    server_name $domain;
    ssl_certificate     $cert/fullchain.pem;
    ssl_certificate_key $cert/privkey.pem;
    include /etc/nginx/snippets/ssl-common.inc;
EOF

    primera=""
    for route in ${ROUTES:-}; do
      izq=${route%%=*}
      [ "${izq%%/*}" = "$domain" ] || continue
      case "$izq" in */*) ;; *) echo "40-sitios: ruta sin prefijo en ROUTES: $route" >&2; continue ;; esac
      ruta=/${izq#*/}; ruta=${ruta%/}
      upstream=$(con_puerto "${route#*=}")
      [ -n "$primera" ] || primera=$ruta
      cat <<EOF

    # $domain$ruta/ -> $upstream
    location = $ruta { return 301 $ruta/\$is_args\$args; }
    location ^~ $ruta/ {
        set \$upstream $upstream;
        rewrite ^$ruta(/.*)\$ \$1 break;
        proxy_pass http://\$upstream;
        include /etc/nginx/snippets/proxy-common.inc;
        proxy_set_header X-Forwarded-Prefix $ruta;
    }
EOF
    done

    upstream=""
    for site in ${SITES:-}; do
      [ "${site%%=*}" = "$domain" ] && upstream=$(con_puerto "${site#*=}")
    done
    if [ -n "$upstream" ]; then
      cat <<EOF

    # $domain/ -> $upstream
    location / {
        set \$upstream http://$upstream;
        proxy_pass \$upstream;
        include /etc/nginx/snippets/proxy-common.inc;
    }
}
EOF
    else
      cat <<EOF

    location = / { return 302 $primera/; }
    location / { return 404; }
}
EOF
    fi
  done
} > "$OUT"

echo "40-sitios: configuración generada en $OUT" >&2
