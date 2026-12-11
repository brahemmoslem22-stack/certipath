import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { type Observable, shareReplay } from 'rxjs';
import { API_URL, versParams } from './api';
import type {
  Certification,
  CertificationDetail,
  FiltresCatalogue,
  NouvelAvis,
  OptionsFiltres,
  PageResultat,
  Ressource,
  TypeRessource,
} from '../models/certification.model';

@Injectable({ providedIn: 'root' })
export class CertificationService {
  private readonly http = inject(HttpClient);

  /** Données qui changent rarement : une seule requête par session, partagée entre les pages. */
  private optionsCache$?: Observable<OptionsFiltres>;
  private ressourcesCache$?: Observable<Ressource[]>;

  lister(filtres: FiltresCatalogue): Observable<PageResultat<Certification>> {
    return this.http.get<PageResultat<Certification>>(`${API_URL}/certifications`, { params: versParams(filtres) });
  }

  populaires(limite = 4): Observable<Certification[]> {
    return this.http.get<Certification[]>(`${API_URL}/certifications/populaires`, { params: versParams({ limite }) });
  }

  optionsFiltres(): Observable<OptionsFiltres> {
    this.optionsCache$ ??= this.http
      .get<OptionsFiltres>(`${API_URL}/certifications/filtres`)
      .pipe(shareReplay({ bufferSize: 1, refCount: false }));
    return this.optionsCache$;
  }

  detail(id: number): Observable<CertificationDetail> {
    return this.http.get<CertificationDetail>(`${API_URL}/certifications/${id}`);
  }

  publierAvis(id: number, avis: NouvelAvis): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${API_URL}/certifications/${id}/avis`, avis);
  }

  ressources(filtres: { type?: TypeRessource; certificationId?: number; q?: string } = {}): Observable<Ressource[]> {
    const sansFiltre = !filtres.type && !filtres.certificationId && !filtres.q;
    if (sansFiltre) {
      this.ressourcesCache$ ??= this.http
        .get<Ressource[]>(`${API_URL}/ressources`)
        .pipe(shareReplay({ bufferSize: 1, refCount: false }));
      return this.ressourcesCache$;
    }
    return this.http.get<Ressource[]>(`${API_URL}/ressources`, { params: versParams(filtres) });
  }
}
