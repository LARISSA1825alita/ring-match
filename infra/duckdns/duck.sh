#!/usr/bin/env bash
# Mantiene los subdominios DuckDNS apuntando a la IP pública actual del EC2.
# Cron (cada 5 min), con el token guardado en /home/ubuntu/.duckdns (chmod 600):
#   */5 * * * * /home/ubuntu/ring-match/infra/duckdns/duck.sh >/dev/null 2>&1
# Un solo cron actualiza los subdominios de los dos proyectos, por ejemplo:
#   DUCKDNS_DOMAINS=ringmatch,ringmatch-test,proyecto2,proyecto2-test
set -euo pipefail
CONFIG="${DUCKDNS_CONFIG:-$HOME/.duckdns}"
[ -f "$CONFIG" ] && source "$CONFIG"   # define DUCKDNS_TOKEN y DUCKDNS_DOMAINS
: "${DUCKDNS_TOKEN:?Define DUCKDNS_TOKEN}"
: "${DUCKDNS_DOMAINS:?Define DUCKDNS_DOMAINS (sin .duckdns.org, separados por coma)}"
curl -fsS "https://www.duckdns.org/update?domains=${DUCKDNS_DOMAINS}&token=${DUCKDNS_TOKEN}&ip=" && echo
