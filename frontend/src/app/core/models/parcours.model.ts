import type { Domaine, EditeurResume, Niveau, Ressource } from './certification.model';
import type { Badge } from './exam.model';

export type StatutEtape = 'REUSSIE' | 'EN_PREPARATION' | 'A_VENIR';

export interface ReponsesQuestionnaire {
  niveau: Niveau;
  domaine: Domaine;
  budgetMaxTND: number;
  heuresSemaine: number;
}

/** Étape d'un aperçu (visiteur non connecté). */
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

export interface ApercuParcours {
  reponses: ReponsesQuestionnaire;
  etapes: EtapeGeneree[];
  exclues: CertificationExclue[];
  coutTotalTND: number;
  dureeTotaleMois: number;
}

/** Étape d'un parcours enregistré. */
export interface EtapeParcours {
  id: number;
  parcoursId: number;
  certificationId: number;
  ordre: number;
  statut: StatutEtape;
  scorePreparation: number;
  dateReussite: string | null;
  certification: {
    id: number;
    nom: string;
    code: string;
    niveau: Niveau;
    domaine: Domaine;
    dureeMois: number;
    validiteAns: number | null;
    coutTND: number;
    description: string;
    editeur: EditeurResume;
    ressources?: Ressource[];
    _count?: { questions: number };
  };
}

export interface Parcours {
  id: number;
  utilisateurId: number;
  domaine: Domaine;
  niveauInitial: Niveau;
  budgetMaxTND: number;
  heuresSemaine: number;
  coutTotalTND: number;
  dureeTotaleMois: number;
  dateCreation: string;
  etapes: EtapeParcours[];
}

export interface ResumeParcours {
  id: number;
  domaine: Domaine;
  niveauInitial: Niveau;
  coutTotalTND: number;
  dureeTotaleMois: number;
  dateCreation: string;
  nbEtapes: number;
  nbReussies: number;
  etapes: { statut: StatutEtape; certification: { id: number; nom: string; code: string } }[];
}

export type ResultatGeneration =
  | { enregistre: false; apercu: ApercuParcours }
  | { enregistre: true; parcours: Parcours; exclues: CertificationExclue[]; nouveauxBadges: Badge[] };

export interface ResultatChangementStatut {
  parcours: Parcours;
  nouveauxBadges: Badge[];
}

export const LIBELLES_STATUT: Record<StatutEtape, string> = {
  REUSSIE: 'Réussie',
  EN_PREPARATION: 'En préparation',
  A_VENIR: 'À venir',
};

/** Étape générique affichée par la feuille de route (aperçu ou parcours enregistré). */
export interface EtapeAffichee {
  id: number | null;
  ordre: number;
  certificationId: number;
  nom: string;
  code: string;
  niveau: Niveau;
  coutTND: number;
  dureeMois: number;
  statut: StatutEtape;
  scorePreparation: number | null;
  nbQuestions: number | null;
}
