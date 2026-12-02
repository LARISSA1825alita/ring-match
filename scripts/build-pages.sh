#!/usr/bin/env bash
# Compila la demo del frontend (sin backend) dentro de docs/, que es la carpeta que
# GitHub Pages publica desde la rama prod.
# Uso (en develop): ./scripts/build-pages.sh  ->  commit  ->  PR develop → test → prod
set -euo pipefail
cd "$(dirname "$0")/.."

REPO_NAME=$(basename -s .git "$(git remote get-url origin)")

(cd frontend && npm ci && VITE_DEMO=true VITE_BASE="/${REPO_NAME}/" npm run build)

# Se reemplaza solo la compilación anterior; el SRS y su generador se conservan.
[ -d docs/assets ] && find docs/assets -type f -delete && find docs/assets -type d -empty -delete
rsync -a --exclude .git frontend/dist/ docs/
cp docs/index.html docs/404.html   # rutas de React Router al recargar la página
touch docs/.nojekyll

echo "Demo compilada en docs/. Haz commit y súbela a prod por PR para publicarla."
