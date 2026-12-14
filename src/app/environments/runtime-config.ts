/**
 * Configuration lue au demarrage depuis window.__env (fichier /assets/env.js,
 * genere par le conteneur a partir de ses variables d'environnement).
 * Un seul build Angular sert la VM, OpenShift et tous les environnements.
 */
export interface RuntimeConfig {
  API_URL: string;
  KEYCLOAK_URL: string;
  KEYCLOAK_REALM: string;
  KEYCLOAK_CLIENT_ID: string;
  API_PREFIX: string;
  SUPERSET_URL: string;
}

const DEFAULTS: RuntimeConfig = {
  API_URL: 'http://localhost:8082',
  KEYCLOAK_URL: 'http://localhost:8180/',
  KEYCLOAK_REALM: 'ipalg',
  KEYCLOAK_CLIENT_ID: 'ipalg-front',
  API_PREFIX: '/api',
  SUPERSET_URL: '',
};

const raw = ((globalThis as { __env?: Partial<RuntimeConfig> }).__env ?? {}) as Partial<RuntimeConfig>;

function pick<K extends keyof RuntimeConfig>(key: K): string {
  const v = raw[key];
  return typeof v === 'string' && v.trim() !== '' ? v.trim() : DEFAULTS[key];
}

export const runtimeConfig: RuntimeConfig = {
  API_URL: pick('API_URL').replace(/\/+$/, ''),
  KEYCLOAK_URL: typeof raw.KEYCLOAK_URL === 'string' ? raw.KEYCLOAK_URL.trim() : DEFAULTS.KEYCLOAK_URL,
  KEYCLOAK_REALM: pick('KEYCLOAK_REALM'),
  KEYCLOAK_CLIENT_ID: pick('KEYCLOAK_CLIENT_ID'),
  API_PREFIX: pick('API_PREFIX') === '/' ? '' : pick('API_PREFIX').replace(/\/+$/, ''),
  SUPERSET_URL: typeof raw.SUPERSET_URL === 'string' ? raw.SUPERSET_URL.trim() : '',
};

export const authEnabled = runtimeConfig.KEYCLOAK_URL !== '';
