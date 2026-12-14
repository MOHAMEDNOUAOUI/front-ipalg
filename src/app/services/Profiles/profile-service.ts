import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../environments/environment';
import { ApiResponse, BackEndResponse } from '../../interfaces/PageableResponse';
import { Permission, Profil } from '../../Models/Environnement/Profil';
import { Dynamicutils } from '../../utils/dynamicutils';

export interface ProfilForm {
  code?: string;
  libelle: string;
  description?: string;
  actif?: boolean;
  permissions: string[];
}

/** Profils et catalogue des permissions (service users-admin). */
@Injectable({ providedIn: 'root' })
export class ProfileService {
  private readonly http = inject(HttpClient);
  private readonly utils = inject(Dynamicutils);
  private readonly uri = `${environment.services.users}/profils`;

  list(filter: object) {
    const params: HttpParams = this.utils.DynamicParams(filter);
    return this.http.get<BackEndResponse<Profil>>(this.uri, { params });
  }

  get(id: string) {
    return this.http.get<ApiResponse<Profil>>(`${this.uri}/${id}`);
  }

  create(form: ProfilForm) {
    return this.http.post<ApiResponse<Profil>>(this.uri, form);
  }

  update(id: string, form: ProfilForm) {
    return this.http.put<ApiResponse<Profil>>(`${this.uri}/${id}`, form);
  }

  remove(id: string) {
    return this.http.delete<void>(`${this.uri}/${id}`);
  }

  permissions() {
    return this.http.get<ApiResponse<Permission[]>>(`${this.uri}/permissions`);
  }
}
