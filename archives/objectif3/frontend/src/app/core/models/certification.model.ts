export type Niveau = 'DEBUTANT' | 'INTERMEDIAIRE' | 'AVANCE';
export type Domaine = 'CLOUD' | 'RESEAUX' | 'CYBERSECURITE' | 'DEVOPS' | 'DATA' | 'TELECOM';
export type TypeRessource = 'COURS_GRATUIT' | 'PROGRAMME_ETUDIANT' | 'CENTRE_EXAMEN';
export type TriCatalogue = 'pertinence' | 'cout_asc' | 'cout_desc' | 'duree' | 'nom' | 'populaire';

export interface EditeurResume {
  id: number;
  nom: string;
  logoUrl?: string | null;
}

export interface Editeur extends EditeurResume {
  siteWeb: string | null;
}

/** Certification telle qu'affichée dans le catalogue. */
export interface Certification {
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
  nbParcours: number;
  nbQuestions: number;
  nbAvis: number;
  noteMoyenne: number | null;
}

export interface CertificationResume {
  id: number;
  nom: string;
  code: string;
  niveau: Niveau;
  coutTND: number;
  editeur: EditeurResume;
}

export interface Ressource {
  id: number;
  certificationId: number | null;
  titre: string;
  type: TypeRessource;
  url: string;
  description: string;
  localisationTunisie: string | null;
  certification?: { id: number; nom: string; code: string } | null;
}

export interface AvisPublic {
  id: number;
  note: number;
  commentaire: string;
  conseils: string | null;
  dateCreation: string;
  auteur: string;
  ecole: string | null;
}

export interface CertificationDetail extends Omit<Certification, 'nbAvis' | 'editeur'> {
  editeur: Editeur;
  prerequis: CertificationResume[];
  debloque: CertificationResume[];
  ressources: Ressource[];
  avis: AvisPublic[];
  nbQuestions: number;
}

export interface FiltresCatalogue {
  q?: string;
  domaine?: Domaine[];
  niveau?: Niveau[];
  editeurId?: number[];
  budgetMax?: number | null;
  avecExamen?: boolean;
  tri?: TriCatalogue;
  page?: number;
  limite?: number;
}

export interface OptionsFiltres {
  editeurs: { id: number; nom: string; nbCertifications: number }[];
  domaines: Domaine[];
  niveaux: Niveau[];
  coutMin: number;
  coutMax: number;
}

export interface PageResultat<T> {
  items: T[];
  total: number;
  page: number;
  pages: number;
  limite: number;
}

export interface NouvelAvis {
  note: number;
  commentaire: string;
  conseils?: string | null;
}

export const LIBELLES_NIVEAU: Record<Niveau, string> = {
  DEBUTANT: 'Débutant',
  INTERMEDIAIRE: 'Intermédiaire',
  AVANCE: 'Avancé',
};

export const LIBELLES_DOMAINE: Record<Domaine, string> = {
  CLOUD: 'Cloud',
  RESEAUX: 'Réseaux',
  CYBERSECURITE: 'Cybersécurité',
  DEVOPS: 'DevOps',
  DATA: 'Data',
  TELECOM: 'Télécom',
};

export const DESCRIPTIONS_DOMAINE: Record<Domaine, string> = {
  CLOUD: 'AWS, Azure, Google Cloud',
  RESEAUX: 'Cisco, Huawei, CompTIA',
  CYBERSECURITE: 'SOC, sécurité, hacking éthique',
  DEVOPS: 'Kubernetes, Terraform, Linux',
  DATA: 'Ingénierie et analyse de données',
  TELECOM: '5G, réseau d’accès radio',
};

export const LIBELLES_TYPE_RESSOURCE: Record<TypeRessource, string> = {
  COURS_GRATUIT: 'Cours gratuit',
  PROGRAMME_ETUDIANT: 'Programme étudiant',
  CENTRE_EXAMEN: 'Centre d’examen',
};

export const LIBELLES_TRI: Record<TriCatalogue, string> = {
  pertinence: 'Pertinence',
  populaire: 'Les plus choisies',
  cout_asc: 'Coût croissant',
  cout_desc: 'Coût décroissant',
  duree: 'Durée de préparation',
  nom: 'Nom (A à Z)',
};
