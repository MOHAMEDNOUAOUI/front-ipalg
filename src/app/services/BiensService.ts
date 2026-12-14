import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../environments/environment';
import { ApiResponse, BackEndResponse } from '../interfaces/PageableResponse';
import { Valeur } from '../Models/Environnement/Categorie';
import { Bien, BienForm } from '../Models/Patrimoine/Bien';
import { Dynamicutils } from '../utils/dynamicutils';

/** Base patrimoniale (module patrimoine) : biens, workflow de validation, et listes en cascade des categories. */
@Injectable({ providedIn: 'root' })
export class BiensService {
  private readonly http = inject(HttpClient);
  private readonly utils = inject(Dynamicutils);
  private readonly base = environment.services.patrimoine + '/biens';
  private readonly env = environment.services.env;

  list(filter: object) {
    return this.http.get<BackEndResponse<Bien>>(this.base, {
      params: this.utils.DynamicParams(filter),
    });
  }

  get(id: string) {
    return this.http.get<ApiResponse<Bien>>(`${this.base}/${id}`);
  }

  create(form: BienForm) {
    return this.http.post<ApiResponse<Bien>>(this.base, form);
  }

  update(id: string, form: BienForm) {
    return this.http.put<ApiResponse<Bien>>(`${this.base}/${id}`, form);
  }

  submit(id: string) {
    return this.http.post<ApiResponse<Bien>>(`${this.base}/${id}/soumission`, {});
  }

  validate(id: string) {
    return this.http.post<ApiResponse<Bien>>(`${this.base}/${id}/validation`, {});
  }

  reject(id: string, motif: string) {
    return this.http.post<ApiResponse<Bien>>(`${this.base}/${id}/rejet`, { motif });
  }

  archive(id: string) {
    return this.http.post<ApiResponse<Bien>>(`${this.base}/${id}/archivage`, {});
  }

  remove(id: string) {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

  /** Valeurs proposees pour un niveau compte tenu des valeurs deja choisies dans les autres niveaux. */
  options(niveauId: string, selectedValeurIds: string[]) {
    let params = new HttpParams();
    selectedValeurIds.forEach((id) => (params = params.append('selected', id)));
    return this.http.get<ApiResponse<Valeur[]>>(`${this.env}/niveaux/${niveauId}/options`, {
      params,
    });
  }
}
