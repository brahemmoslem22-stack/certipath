import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { type Observable } from 'rxjs';
import { API_URL, versParams } from './api';
import type {
  BadgeUtilisateur,
  Examen,
  ResultatExamen,
  SoumissionExamen,
  TableauDeBord,
  Tentative,
} from '../models/exam.model';

@Injectable({ providedIn: 'root' })
export class ExamService {
  private readonly http = inject(HttpClient);

  demarrer(certificationId: number): Observable<Examen> {
    return this.http.get<Examen>(`${API_URL}/examens/${certificationId}`);
  }

  soumettre(certificationId: number, soumission: SoumissionExamen): Observable<ResultatExamen> {
    return this.http.post<ResultatExamen>(`${API_URL}/examens/${certificationId}/tentatives`, soumission);
  }

  historique(certificationId?: number): Observable<Tentative[]> {
    return this.http.get<Tentative[]>(`${API_URL}/examens/tentatives`, { params: versParams({ certificationId }) });
  }

  tableauDeBord(): Observable<TableauDeBord> {
    return this.http.get<TableauDeBord>(`${API_URL}/moi/tableau-de-bord`);
  }

  badges(): Observable<BadgeUtilisateur[]> {
    return this.http.get<BadgeUtilisateur[]>(`${API_URL}/moi/badges`);
  }
}
