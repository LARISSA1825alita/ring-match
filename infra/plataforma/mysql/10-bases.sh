#!/bin/sh
# Crea o actualiza una base de datos y un usuario por proyecto y ambiente (idempotente).
#   BASES="base:usuario:clave base2:usuario2:clave2"   (usa claves sin espacios ni comillas)
# Corre solo la primera vez que arranca MySQL y, después, desde cada pipeline de Jenkins:
#   docker exec -e BASES="ringmatch_test:ringmatch_test:clave" plataforma-mysql /docker-entrypoint-initdb.d/10-bases.sh
# Cada usuario solo tiene permisos sobre su propia base.
set -eu

sql=""
for entry in ${BASES:-}; do
  db=$(echo "$entry" | cut -d: -f1)
  user=$(echo "$entry" | cut -d: -f2)
  pass=$(echo "$entry" | cut -d: -f3-)
  if [ -z "$db" ] || [ -z "$user" ] || [ -z "$pass" ]; then
    echo "10-bases: entrada inválida '$entry' (formato base:usuario:clave)" >&2
    exit 1
  fi
  sql="$sql
CREATE DATABASE IF NOT EXISTS \`$db\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS '$user'@'%' IDENTIFIED BY '$pass';
ALTER USER '$user'@'%' IDENTIFIED BY '$pass';
GRANT ALL PRIVILEGES ON \`$db\`.* TO '$user'@'%';"
  echo "10-bases: base '$db' lista para el usuario '$user'" >&2
done

if [ -n "$sql" ]; then
  mysql --protocol=socket -uroot -p"$MYSQL_ROOT_PASSWORD" -e "$sql
FLUSH PRIVILEGES;"
fi
