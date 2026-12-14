// Valeurs de developpement (ng serve). Dans le conteneur ce fichier est remplace
// par celui que genere docker/entry.sh. KEYCLOAK_URL vide = pas d'authentification (aucune connexion demandee).
window.__env = {
  API_URL: "http://localhost:8082",
  KEYCLOAK_URL: "http://localhost:8180/",
  KEYCLOAK_REALM: "ipalg",
  KEYCLOAK_CLIENT_ID: "ipalg-front",
  API_PREFIX: "/api",
  SUPERSET_URL: ""
};
