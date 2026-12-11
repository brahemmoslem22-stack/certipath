import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { type Observable } from 'rxjs';
import { API_URL } from './api';

export type SujetContact = 'QUESTION' | 'SUGGESTION' | 'ERREUR_CATALOGUE' | 'PARTENARIAT' | 'AUTRE';

export interface MessageContact {
  nom: string;
  email: string;
  sujet: SujetContact;
  message: string;
  /** Champ piège anti-robots, toujours vide pour un humain. */
  siteWeb?: string;
}

export const LIBELLES_SUJET: Record<SujetContact, string> = {
  QUESTION: 'Une question sur une certification',
  SUGGESTION: 'Une suggestion d’amélioration',
  ERREUR_CATALOGUE: 'Signaler une erreur (prix, prérequis…)',
  PARTENARIAT: 'Partenariat (club, école, entreprise)',
  AUTRE: 'Autre',
};

@Injectable({ providedIn: 'root' })
export class ContactService {
  private readonly http = inject(HttpClient);

  envoyer(message: MessageContact): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${API_URL}/contact`, message);
  }
}
