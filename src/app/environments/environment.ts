import { Environment } from './env.interface';
import { runtimeConfig as cfg } from './runtime-config';

// L'hote et le prefixe viennent de la configuration runtime (voir runtime-config.ts).
// Les noms de services sont fixes : application neuve, pas de nom a aligner avec un client.
const base = cfg.API_URL + cfg.API_PREFIX;

export const URI = cfg.API_URL;
export const environment: Environment = {
  services: {
    auth: base,
    users: base + '/users',
    env: base + '/environment-admin',
    patrimoine: base + '/patrimoine',
  },
};
