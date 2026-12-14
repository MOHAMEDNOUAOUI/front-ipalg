export interface Niveau {
  id: string;
  code: string;
  libelle: string;
  ordreAffichage: number;
  prioriteHeritage: number;
  obligatoire: boolean;
  actif: boolean;
  valeursCount: number;
}

export interface Valeur {
  id: string;
  niveauId: string;
  niveauCode: string;
  code: string;
  libelle: string;
  actif: boolean;
}
