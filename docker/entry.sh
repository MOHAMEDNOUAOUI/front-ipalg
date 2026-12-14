#!/bin/sh
# Genere /tmp/runtime/env.js a partir des variables d'environnement du conteneur,
# puis lance nginx. Meme script pour la VM (--env-file) et OpenShift (ConfigMap/envFrom).
set -eu

REQUIRED_VARS="API_URL KEYCLOAK_URL KEYCLOAK_REALM KEYCLOAK_CLIENT_ID"
OPTIONAL_VARS="API_PREFIX SUPERSET_URL"

missing=0
for v in $REQUIRED_VARS; do
  eval "val=\${$v:-}"
  if [ -z "$val" ]; then
    echo "ERREUR : variable obligatoire '$v' absente." >&2
    missing=1
  fi
done
if [ "$missing" = 1 ]; then
  echo "Exemple : docker run --env-file ./env.list -p 8080:8080 ipalg-front" >&2
  exit 1
fi

mkdir -p /tmp/runtime
{
  echo "window.__env = {"
  first=1
  for v in $REQUIRED_VARS $OPTIONAL_VARS; do
    eval "val=\${$v:-}"
    # echappe \ et " pour rester du JavaScript valide
    esc=$(printf '%s' "$val" | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g')
    [ "$first" = 1 ] && first=0 || echo ","
    printf '  %s: "%s"' "$v" "$esc"
  done
  echo
  echo "};"
} > /tmp/runtime/env.js
chmod 644 /tmp/runtime/env.js

exec "$@"
