export interface Permission {
  code: string;
  module: string;
  action: string;
  libelle: string;
}

export interface Profil {
  id: string;
  code: string;
  libelle: string;
  description?: string | null;
  actif: boolean;
  systeme: boolean;
  permissionsCount: number;
  /** Rempli seulement par le detail d'un profil, pas par la liste. */
  permissions: string[];
  checked?: boolean;
}
