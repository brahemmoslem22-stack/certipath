import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { type Observable } from 'rxjs';
import { API_URL } from './api';
import type {
  Parcours,
  ReponsesQuestionnaire,
  ResultatChangementStatut,
  ResultatGeneration,
  ResumeParcours,
  StatutEtape,
} from '../models/parcours.model';

const CLE_REPONSES = 'certipath.questionnaire';

@Injectable({ providedIn: 'root' })
export class ParcoursService {
  private readonly http = inject(HttpClient);

  generer(reponses: ReponsesQuestionnaire): Observable<ResultatGeneration> {
    return this.http.post<ResultatGeneration>(`${API_URL}/parcours/generer`, reponses);
  }

  mesParcours(): Observable<ResumeParcours[]> {
    return this.http.get<ResumeParcours[]>(`${API_URL}/parcours`);
  }

  detail(id: number): Observable<Parcours> {
    return this.http.get<Parcours>(`${API_URL}/parcours/${id}`);
  }

  changerStatut(parcoursId: number, etapeId: number, statut: StatutEtape): Observable<ResultatChangementStatut> {
    return this.http.patch<ResultatChangementStatut>(`${API_URL}/parcours/${parcoursId}/etapes/${etapeId}`, { statut });
  }

  supprimer(id: number): Observable<void> {
    return this.http.delete<void>(`${API_URL}/parcours/${id}`);
  }

  /** Conserve les réponses d'un visiteur pour les retrouver après connexion. */
  memoriserReponses(reponses: ReponsesQuestionnaire): void {
    try {
      sessionStorage.setItem(CLE_REPONSES, JSON.stringify(reponses));
    } catch {
      /* stockage indisponible */
    }
  }

  reponsesMemorisees(): ReponsesQuestionnaire | null {
    try {
      const brut = sessionStorage.getItem(CLE_REPONSES);
      return brut ? (JSON.parse(brut) as ReponsesQuestionnaire) : null;
    } catch {
      return null;
    }
  }

  oublierReponses(): void {
    try {
      sessionStorage.removeItem(CLE_REPONSES);
    } catch {
      /* stockage indisponible */
    }
  }
}
