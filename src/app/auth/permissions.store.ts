import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../environments/environment';
import { authEnabled } from '../environments/runtime-config';

/**
 * Permissions de l'utilisateur connecte. Elles viennent du backend (profil de l'utilisateur), pas de Keycloak :
 * le front ne fait que masquer ce que le backend refuserait de toute facon.
 */
@Injectable({ providedIn: 'root' })
export class PermissionsStore {
  private readonly http = inject(HttpClient);
  private readonly granted = signal<ReadonlySet<string>>(new Set());

  /** Faux tant que la liste n'est pas arrivee, ou si le backend est injoignable. */
  readonly loaded = signal(false);

  /** Sans authentification (developpement local) tout est visible. Sans code demande : visible. */
  can(code?: string): boolean {
    if (!authEnabled || !code) return true;
    return this.granted().has(code);
  }

  canAny(codes: readonly string[]): boolean {
    return codes.some((c) => this.can(c));
  }

  /** Appele au demarrage, apres la connexion. Un echec laisse l'application sans aucun droit. */
  async load(): Promise<void> {
    if (!authEnabled) {
      this.loaded.set(true);
      return;
    }
    try {
      const res = await firstValueFrom(
        this.http.get<{ data: string[] }>(`${environment.services.users}/me/permissions`)
      );
      this.granted.set(new Set(res.data ?? []));
      this.loaded.set(true);
    } catch (e) {
      console.error('Permissions indisponibles', e);
      this.granted.set(new Set());
      this.loaded.set(false);
    }
  }
}
