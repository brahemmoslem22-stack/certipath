import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { type Observable, tap } from 'rxjs';
import { API_URL } from './api';
import { AuthService } from './auth.service';
import type { Utilisateur } from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  modifierProfil(donnees: { nom?: string; ecole?: string | null }): Observable<Utilisateur> {
    return this.http
      .patch<Utilisateur>(`${API_URL}/moi/profil`, donnees)
      .pipe(tap((u) => this.auth.definirUtilisateur(u)));
  }

  changerMotDePasse(actuel: string, nouveau: string): Observable<void> {
    return this.http.patch<void>(`${API_URL}/moi/mot-de-passe`, { actuel, nouveau });
  }

  /** Supprime définitivement le compte connecté puis ferme la session. */
  supprimerCompte(motDePasse: string): Observable<void> {
    return this.http
      .delete<void>(`${API_URL}/moi/compte`, { body: { motDePasse } })
      .pipe(tap(() => this.auth.deconnexion()));
  }
}
