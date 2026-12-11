import type { Domaine, Niveau, TypeRessource } from '../../core/models/certification.model';
import type { Role } from '../../core/models/user.model';

export interface StatistiquesAdmin {
  utilisateurs: number;
  certifications: number;
  questions: number;
  ressources: number;
  parcours: number;
  tentatives: number;
  avisEnAttente: number;
  messagesATraiter: number;
  scoreMoyen: number | null;
  certificationsSansQuestions: { id: number; nom: string; code: string }[];
}

export interface EditeurAdmin {
  id: number;
  nom: string;
  logoUrl: string | null;
  siteWeb: string | null;
  _count?: { certifications: number };
}

export interface CertificationAdmin {
  id: number;
  editeurId: number;
  nom: string;
  code: string;
  niveau: Niveau;
  domaine: Domaine;
  dureeMois: number;
  validiteAns: number | null;
  coutTND: number;
  description: string;
  prerequisIds: number[];
  editeur: { id: number; nom: string };
  _count: { questions: number; ressources: number; etapes: number };
}

export type CertificationSaisie = Omit<CertificationAdmin, 'id' | 'editeur' | '_count'>;

export interface OptionAdmin {
  id?: number;
  texte: string;
  estCorrecte: boolean;
}

export interface QuestionAdmin {
  id: number;
  certificationId: number;
  intitule: string;
  explications: string;
  domaineSujet: string;
  options: OptionAdmin[];
  certification: { id: number; nom: string; code: string };
}

export type QuestionSaisie = Omit<QuestionAdmin, 'id' | 'certification'>;

export interface RessourceAdmin {
  id: number;
  certificationId: number | null;
  titre: string;
  type: TypeRessource;
  url: string;
  description: string;
  localisationTunisie: string | null;
  certification: { id: number; nom: string; code: string } | null;
}

export type RessourceSaisie = Omit<RessourceAdmin, 'id' | 'certification'>;

export interface AvisAdmin {
  id: number;
  note: number;
  commentaire: string;
  conseils: string | null;
  estValide: boolean;
  dateCreation: string;
  utilisateur: { id: number; nom: string; email: string };
  certification: { id: number; nom: string; code: string };
}

export interface UtilisateurAdmin {
  id: number;
  nom: string;
  email: string;
  role: Role;
  ecole: string | null;
  dateCreation: string;
  nbParcours: number;
  nbTentatives: number;
}
