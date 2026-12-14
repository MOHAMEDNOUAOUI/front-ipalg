// Template du fichier de configuration runtime. Au demarrage du conteneur,
// docker/entry.sh genere /assets/env.js a partir des variables d'environnement.
// Ne pas mettre de secret ici : ce fichier est lisible par le navigateur.
window.__env = {
  API_URL: "$API_URL",
  KEYCLOAK_URL: "$KEYCLOAK_URL",
  KEYCLOAK_REALM: "$KEYCLOAK_REALM",
  KEYCLOAK_CLIENT_ID: "$KEYCLOAK_CLIENT_ID",
  API_PREFIX: "$API_PREFIX",
  SUPERSET_URL: "$SUPERSET_URL"
};
