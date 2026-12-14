export type StatutBien = 'BROUILLON' | 'EN_VALIDATION' | 'VALIDE' | 'REJETE' | 'ARCHIVE';
export type EtatBien = 'EXCELLENT' | 'BON' | 'MOYEN' | 'MAUVAIS' | 'HORS_SERVICE';

export const STATUT_LABELS: Record<StatutBien, string> = {
  BROUILLON: 'Brouillon',
  EN_VALIDATION: 'En validation',
  VALIDE: 'Validé',
  REJETE: 'Rejeté',
  ARCHIVE: 'Archivé',
};

export const ETAT_LABELS: Record<EtatBien, string> = {
  EXCELLENT: 'Excellent',
  BON: 'Bon',
  MOYEN: 'Moyen',
  MAUVAIS: 'Mauvais',
  HORS_SERVICE: 'Hors service',
};

export interface BienCategorie {
  niveauId: string;
  niveauCode: string;
  valeurId: string;
  valeurCode: string;
  valeurLibelle: string;
}

export interface Bien {
  id: string;
  code: string;
  designation: string;
  parentId: string | null;
  statut: StatutBien;
  etat: EtatBien | null;
  entiteGestionnaire: string | null;
  consistance: string | null;
  proprietaire: string | null;
  adresse: string | null;
  ville: string | null;
  region: string | null;
  pays: string | null;
  latitude: number | null;
  longitude: number | null;
  superficie: number | null;
  valeurComptable: number | null;
  motifRejet: string | null;
  categories: BienCategorie[];
  version: number;
  createdAt?: string;
  createdBy?: string;
  updatedAt?: string;
  updatedBy?: string;
  /** Champs d'affichage calcules par le store pour la table. */
  statutLabel?: string;
  etatLabel?: string;
  categoriesLabel?: string;
}

/** Ce que le formulaire envoie (le code et le statut sont attribues par le serveur). */
export interface BienForm {
  designation: string;
  parentId?: string | null;
  etat?: EtatBien | null;
  entiteGestionnaire?: string | null;
  consistance?: string | null;
  proprietaire?: string | null;
  adresse?: string | null;
  ville?: string | null;
  region?: string | null;
  pays?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  superficie?: number | null;
  valeurComptable?: number | null;
  valeurIds: string[];
}
