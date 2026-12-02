#!/usr/bin/env bash
# Publica la demo del frontend (sin backend) en la rama gh-pages de GitHub Pages.
# Uso: ./scripts/deploy-pages.sh   ->   https://<usuario>.github.io/<repo>/
set -euo pipefail
cd "$(dirname "$0")/../frontend"

REPO_URL=$(git remote get-url origin)
REPO_NAME=$(basename -s .git "$REPO_URL")
AUTHOR_NAME=$(git config user.name)
AUTHOR_EMAIL=$(git config user.email)

npm ci
VITE_DEMO=true VITE_BASE="/${REPO_NAME}/" npm run build
cp dist/index.html dist/404.html   # rutas de React Router al recargar la página
touch dist/.nojekyll

cd dist
[ -d .git ] || git init -q -b gh-pages
git add -A
git -c user.name="$AUTHOR_NAME" -c user.email="$AUTHOR_EMAIL" commit -q -m "Publicar demo en GitHub Pages" || echo "Sin cambios que publicar"
git push -f "$REPO_URL" HEAD:gh-pages
echo "Demo publicada en la rama gh-pages de $REPO_URL"
