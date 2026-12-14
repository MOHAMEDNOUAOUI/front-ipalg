import { Injectable } from '@angular/core';
import Keycloak from 'keycloak-js';
import { authEnabled, runtimeConfig } from '../environments/runtime-config';

/** Enveloppe de keycloak-js. Sans KEYCLOAK_URL (dev local) l'authentification est desactivee. */
@Injectable({ providedIn: 'root' })
export class KeycloakService {
  private kc?: Keycloak;

  /** Appele avant le demarrage de l'application : redirige vers Keycloak si non connecte. */
  async init(): Promise<boolean> {
    if (!authEnabled) return true;
    this.kc = new Keycloak({
      url: runtimeConfig.KEYCLOAK_URL,
      realm: runtimeConfig.KEYCLOAK_REALM,
      clientId: runtimeConfig.KEYCLOAK_CLIENT_ID,
    });
    return this.kc.init({
      onLoad: 'login-required',
      pkceMethod: 'S256',
      checkLoginIframe: false,
    });
  }

  get token(): string | undefined {
    return this.kc?.token;
  }

  get username(): string | undefined {
    return this.kc?.tokenParsed?.['preferred_username'];
  }

  /** Roles du realm et du client, pour masquer les menus et ecrans. */
  get roles(): string[] {
    const t = this.kc?.tokenParsed as any;
    return [
      ...(t?.realm_access?.roles ?? []),
      ...(t?.resource_access?.[runtimeConfig.KEYCLOAK_CLIENT_ID]?.roles ?? []),
    ];
  }

  /** Renouvelle le jeton s'il expire dans moins de 30 s. */
  async freshToken(): Promise<string | undefined> {
    if (!this.kc) return undefined;
    try {
      await this.kc.updateToken(30);
    } catch {
      await this.kc.login();
    }
    return this.kc.token;
  }

  logout(): Promise<void> {
    return this.kc ? this.kc.logout({ redirectUri: window.location.origin }) : Promise.resolve();
  }
}
