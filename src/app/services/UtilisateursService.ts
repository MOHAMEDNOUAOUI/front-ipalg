import { Dynamicutils } from './../utils/dynamicutils';
import { Injectable } from '@angular/core';
import { environment } from '../environments/environment';
import { HttpClient } from '@angular/common/http';
import { ApiResponse, BackEndResponse } from '../interfaces/PageableResponse';
import { API_PATHS } from '../environments/apis';
import { Utilisateur } from '../Models/Utilisateur/Utilisateurs';

export interface UtilisateurForm {
  username?: string;
  email?: string;
  phone?: string;
  firstName?: string;
  lastName?: string;
  status?: string;
  profilId?: string | null;
}

@Injectable({
  providedIn: 'root',
})
export class UtilisateursService {
  uri = environment.services.users;
  constructor(private http: HttpClient, private Dynamicutils: Dynamicutils) {}

  fetchAllUtilisateurs(filter: any) {
    const params = this.Dynamicutils.DynamicParams(filter);
    return this.http.get<BackEndResponse<Utilisateur>>(`${this.uri}`, { params });
  }

  create(form: UtilisateurForm) {
    return this.http.post<ApiResponse<Utilisateur>>(`${this.uri}`, form);
  }

  update(id: string, form: UtilisateurForm) {
    return this.http.put<ApiResponse<Utilisateur>>(`${this.uri}/${id}`, form);
  }

  exportUtilisateurs(filter: any) {
    const params = this.Dynamicutils.DynamicParams(filter);

    return this.http.get(`${this.uri}${API_PATHS.Utilisateurs.export}`, {
      params,
      responseType: 'blob', // Type assertion required by Angular
    });
  }
}
