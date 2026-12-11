export type Role = 'ETUDIANT' | 'PROFESSIONNEL' | 'ADMIN';

export interface Utilisateur {
  id: number;
  nom: string;
  email: string;
  role: Role;
  ecole: string | null;
  dateCreation: string;
}

export interface ReponseAuth {
  token: string;
  utilisateur: Utilisateur;
}

export interface DonneesInscription {
  nom: string;
  email: string;
  motDePasse: string;
  role: Exclude<Role, 'ADMIN'>;
  ecole?: string | null;
}

export interface DonneesConnexion {
  email: string;
  motDePasse: string;
}

export const LIBELLES_ROLE: Record<Role, string> = {
  ETUDIANT: 'Étudiant',
  PROFESSIONNEL: 'Professionnel',
  ADMIN: 'Administrateur',
};
