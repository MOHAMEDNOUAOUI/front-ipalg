import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../environments/environment';
import { ApiResponse, BackEndResponse } from '../interfaces/PageableResponse';
import { Niveau, Valeur } from '../Models/Environnement/Categorie';

/** Categories de biens dynamiques : niveaux, valeurs et compatibilites (service environment-admin). */
@Injectable({ providedIn: 'root' })
export class CategoriesService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.services.env;

  niveaux() {
    return this.http.get<ApiResponse<Niveau[]>>(`${this.base}/niveaux`);
  }

  createNiveau(body: { code: string; libelle: string; position?: number; obligatoire: boolean }) {
    return this.http.post<ApiResponse<Niveau>>(`${this.base}/niveaux`, body);
  }

  updateNiveau(n: Niveau, changes: Partial<Pick<Niveau, 'libelle' | 'obligatoire' | 'actif' | 'prioriteHeritage'>>) {
    const body = {
      libelle: n.libelle,
      prioriteHeritage: n.prioriteHeritage,
      obligatoire: n.obligatoire,
      actif: n.actif,
      ...changes,
    };
    return this.http.put<ApiResponse<Niveau>>(`${this.base}/niveaux/${n.id}`, body);
  }

  /** Nouvel ordre : tous les identifiants de niveau, du premier au dernier. */
  reorder(ids: string[]) {
    return this.http.put<ApiResponse<Niveau[]>>(`${this.base}/niveaux/ordre`, { ids });
  }

  deleteNiveau(id: string) {
    return this.http.delete<void>(`${this.base}/niveaux/${id}`);
  }

  valeurs(niveauId: string) {
    const params = new HttpParams().set('niveauId', niveauId).set('size', 200).set('sortBy', 'libelle');
    return this.http.get<BackEndResponse<Valeur>>(`${this.base}/valeurs`, { params });
  }

  createValeur(body: { niveauId: string; code: string; libelle: string }) {
    return this.http.post<ApiResponse<Valeur>>(`${this.base}/valeurs`, body);
  }

  updateValeur(v: Valeur, changes: Partial<Pick<Valeur, 'libelle' | 'actif'>>) {
    return this.http.put<ApiResponse<Valeur>>(`${this.base}/valeurs/${v.id}`, {
      libelle: v.libelle,
      actif: v.actif,
      ...changes,
    });
  }

  /** Tous les liens entre les valeurs de deux niveaux (chaque lien nomme une valeur de chaque niveau, dans un ordre quelconque). */
  rules(niveauAId: string, niveauBId: string) {
    const params = new HttpParams().set('niveauAId', niveauAId).set('niveauBId', niveauBId);
    return this.http.get<ApiResponse<{ valeurAId: string; valeurBId: string }[]>>(`${this.base}/regles`, { params });
  }

  /** Valeurs du niveau cible reliees a cette valeur. */
  links(valeurId: string, niveauId: string) {
    const params = new HttpParams().set('niveauId', niveauId);
    return this.http.get<ApiResponse<Valeur[]>>(`${this.base}/valeurs/${valeurId}/compatibilites`, { params });
  }

  /** Remplace d'un coup toutes les valeurs du niveau cible reliees a cette valeur. */
  replaceLinks(valeurId: string, niveauId: string, valeurIds: string[]) {
    return this.http.put<ApiResponse<Valeur[]>>(`${this.base}/valeurs/${valeurId}/compatibilites`, {
      niveauId,
      valeurIds,
    });
  }
}
