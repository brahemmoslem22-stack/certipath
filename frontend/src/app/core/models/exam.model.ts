import type { Niveau } from './certification.model';
import type { Parcours } from './parcours.model';
import type { Utilisateur } from './user.model';

export interface OptionQuestion {
  id: number;
  texte: string;
}

export interface QuestionExamen {
  id: number;
  intitule: string;
  domaineSujet: string;
  options: OptionQuestion[];
}

export interface Examen {
  certification: { id: number; nom: string; code: string; niveau: Niveau; editeur: { nom: string } };
  dureeLimiteSecondes: number;
  questions: QuestionExamen[];
}

export interface ReponseQuestion {
  questionId: number;
  optionId: number | null;
}

export interface SoumissionExamen {
  questionIds: number[];
  reponses: ReponseQuestion[];
  dureeSecondes: number;
}

export interface CorrectionQuestion {
  questionId: number;
  intitule: string;
  domaineSujet: string;
  explications: string;
  optionChoisieId: number | null;
  optionCorrecteId: number;
  estCorrecte: boolean;
  options: OptionQuestion[];
}

export interface Badge {
  id: number;
  code: string;
  nom: string;
  description: string;
  icone: string;
}

export interface BadgeUtilisateur extends Badge {
  obtenu: boolean;
  dateObtention: string | null;
}

export interface ResultatExamen {
  tentativeId: number;
  datePassage: string;
  dureeSecondes: number;
  scorePourcentage: number;
  bonnesReponses: number;
  totalQuestions: number;
  scorePreparation: number;
  corrections: CorrectionQuestion[];
  parTheme: { theme: string; bonnes: number; total: number; pourcentage: number }[];
  nouveauxBadges: Badge[];
}

export interface Tentative {
  id: number;
  certificationId: number;
  scorePourcentage: number;
  dureeSecondes: number;
  datePassage: string;
  certification: { id: number; nom: string; code: string };
}

export interface RappelExpiration {
  certificationId: number;
  nom: string;
  code: string;
  dateReussite: string;
  dateExpiration: string;
  expiree: boolean;
  bientot: boolean;
}

export interface TableauDeBord {
  utilisateur: Utilisateur;
  indicateurs: {
    certificationsObtenues: number;
    certificationsParcours: number;
    scoreMoyen: number | null;
    nbTentatives: number;
    examensCetteSemaine: number;
    minutesCetteSemaine: number;
    objectifHeuresSemaine: number | null;
  };
  parcoursActif: Parcours | null;
  etapeEnCours: { etapeId: number; certificationId: number; nom: string; scorePreparation: number } | null;
  evolution: {
    certification: { id: number; nom: string; code: string } | null;
    points: { date: string; score: number }[];
  };
  dernieresTentatives: Tentative[];
  badges: BadgeUtilisateur[];
  rappels: RappelExpiration[];
}
