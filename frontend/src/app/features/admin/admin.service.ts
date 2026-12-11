import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { type Observable } from 'rxjs';
import { API_URL, versParams } from '../../core/services/api';
import type { PageResultat } from '../../core/models/certification.model';
import type { Role } from '../../core/models/user.model';
import type {
  AvisAdmin,
  CertificationAdmin,
  CertificationSaisie,
  EditeurAdmin,
  QuestionAdmin,
  QuestionSaisie,
  RessourceAdmin,
  RessourceSaisie,
  StatistiquesAdmin,
  UtilisateurAdmin,
} from './admin.models';

const BASE = `${API_URL}/admin`;

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);

  statistiques(): Observable<StatistiquesAdmin> {
    return this.http.get<StatistiquesAdmin>(`${BASE}/statistiques`);
  }

  // Éditeurs
  editeurs(): Observable<EditeurAdmin[]> {
    return this.http.get<EditeurAdmin[]>(`${BASE}/editeurs`);
  }
  enregistrerEditeur(e: Omit<EditeurAdmin, 'id' | '_count'>, id?: number): Observable<EditeurAdmin> {
    return id
      ? this.http.put<EditeurAdmin>(`${BASE}/editeurs/${id}`, e)
      : this.http.post<EditeurAdmin>(`${BASE}/editeurs`, e);
  }
  supprimerEditeur(id: number): Observable<void> {
    return this.http.delete<void>(`${BASE}/editeurs/${id}`);
  }

  // Certifications
  certifications(q?: string): Observable<CertificationAdmin[]> {
    return this.http.get<CertificationAdmin[]>(`${BASE}/certifications`, { params: versParams({ q }) });
  }
  enregistrerCertification(c: CertificationSaisie, id?: number): Observable<unknown> {
    return id ? this.http.put(`${BASE}/certifications/${id}`, c) : this.http.post(`${BASE}/certifications`, c);
  }
  supprimerCertification(id: number): Observable<void> {
    return this.http.delete<void>(`${BASE}/certifications/${id}`);
  }

  // Questions
  questions(certificationId?: number): Observable<QuestionAdmin[]> {
    return this.http.get<QuestionAdmin[]>(`${BASE}/questions`, { params: versParams({ certificationId }) });
  }
  enregistrerQuestion(q: QuestionSaisie, id?: number): Observable<unknown> {
    return id ? this.http.put(`${BASE}/questions/${id}`, q) : this.http.post(`${BASE}/questions`, q);
  }
  supprimerQuestion(id: number): Observable<void> {
    return this.http.delete<void>(`${BASE}/questions/${id}`);
  }

  // Ressources
  ressources(): Observable<RessourceAdmin[]> {
    return this.http.get<RessourceAdmin[]>(`${BASE}/ressources`);
  }
  enregistrerRessource(r: RessourceSaisie, id?: number): Observable<unknown> {
    return id ? this.http.put(`${BASE}/ressources/${id}`, r) : this.http.post(`${BASE}/ressources`, r);
  }
  supprimerRessource(id: number): Observable<void> {
    return this.http.delete<void>(`${BASE}/ressources/${id}`);
  }

  // Avis
  avis(statut: 'en_attente' | 'valides' | 'tous'): Observable<AvisAdmin[]> {
    return this.http.get<AvisAdmin[]>(`${BASE}/avis`, { params: versParams({ statut }) });
  }
  validerAvis(id: number, estValide: boolean): Observable<unknown> {
    return this.http.patch(`${BASE}/avis/${id}`, { estValide });
  }
  supprimerAvis(id: number): Observable<void> {
    return this.http.delete<void>(`${BASE}/avis/${id}`);
  }

  // Utilisateurs
  utilisateurs(page: number, q?: string): Observable<PageResultat<UtilisateurAdmin>> {
    return this.http.get<PageResultat<UtilisateurAdmin>>(`${BASE}/utilisateurs`, {
      params: versParams({ page, q, limite: 20 }),
    });
  }
  changerRole(id: number, role: Role): Observable<unknown> {
    return this.http.patch(`${BASE}/utilisateurs/${id}/role`, { role });
  }
  supprimerUtilisateur(id: number): Observable<void> {
    return this.http.delete<void>(`${BASE}/utilisateurs/${id}`);
  }
}
