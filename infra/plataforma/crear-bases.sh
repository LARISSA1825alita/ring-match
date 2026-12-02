#!/usr/bin/env bash
# Crea (o actualiza la clave de) bases y usuarios en el MySQL compartido, sin reiniciarlo.
# Normalmente no hace falta: cada pipeline de Jenkins crea la suya. Útil para pruebas manuales.
# Uso: ./crear-bases.sh base:usuario:clave [base2:usuario2:clave2 ...]
set -euo pipefail
[ $# -gt 0 ] || { echo "Uso: $0 base:usuario:clave [...]"; exit 1; }
docker exec -e BASES="$*" plataforma-mysql /docker-entrypoint-initdb.d/10-bases.sh
