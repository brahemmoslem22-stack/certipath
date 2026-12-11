import type { Domaine, Niveau, Role, StatutEtape } from '@prisma/client';

/** Contenu du jeton JWT. */
export interface AuthPayload {
  id: number;
  email: string;
  role: Role;
}

/** Réponses du questionnaire de profil (4 étapes). */
export interface ReponsesQuestionnaire {
  niveau: Niveau;
  domaine: Domaine;
  budgetMaxTND: number;
  heuresSemaine: number;
}

/** Une certification telle que l'utilise le générateur de parcours. */
export interface NoeudCertification {
  id: number;
  nom: string;
  code: string;
  niveau: Niveau;
  domaine: Domaine;
  dureeMois: number;
  coutTND: number;
  prerequisIds: number[];
}

export interface EtapeGeneree {
  ordre: number;
  certificationId: number;
  nom: string;
  code: string;
  niveau: Niveau;
  domaine: Domaine;
  coutTND: number;
  dureeMoisAjustee: number;
  statut: StatutEtape;
}

export interface CertificationExclue {
  certificationId: number;
  nom: string;
  raison: 'BUDGET' | 'PREREQUIS_EXCLU';
}

export interface ParcoursGenere {
  reponses: ReponsesQuestionnaire;
  etapes: EtapeGeneree[];
  exclues: CertificationExclue[];
  coutTotalTND: number;
  dureeTotaleMois: number;
}

/** Réponse envoyée par le candidat pour une question d'examen. */
export interface ReponseExamen {
  questionId: number;
  optionId: number | null;
}

export interface PageResultat<T> {
  items: T[];
  total: number;
  page: number;
  pages: number;
  limite: number;
}
