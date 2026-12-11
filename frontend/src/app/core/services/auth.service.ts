import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { type Observable, of, tap, catchError, map } from 'rxjs';
import { API_URL } from './api';
import type { DonneesConnexion, DonneesInscription, ReponseAuth, Utilisateur } from '../models/user.model';

const CLE_JETON = 'certipath.jeton';
const CLE_UTILISATEUR = 'certipath.utilisateur';

/** Lecture/écriture sûres du stockage local (indisponible en navigation privée stricte). */
function lire(cle: string): string | null {
  try {
    return localStorage.getItem(cle);
  } catch {
    return null;
  }
}
function ecrire(cle: string, valeur: string | null): void {
  try {
    if (valeur === null) localStorage.removeItem(cle);
    else localStorage.setItem(cle, valeur);
  } catch {
    /* stockage indisponible : la session reste en mémoire */
  }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly jeton = signal<string | null>(lire(CLE_JETON));
  private readonly utilisateurCourant = signal<Utilisateur | null>(this.lireUtilisateur());

  readonly utilisateur = this.utilisateurCourant.asReadonly();
  readonly estConnecte = computed(() => this.jeton() !== null && this.utilisateurCourant() !== null);
  readonly estAdmin = computed(() => this.utilisateurCourant()?.role === 'ADMIN');
  readonly initiales = computed(() => {
    const nom = this.utilisateurCourant()?.nom ?? '';
    return nom
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((m) => m[0]?.toUpperCase())
      .join('');
  });

  get token(): string | null {
    return this.jeton();
  }

  inscription(donnees: DonneesInscription): Observable<Utilisateur> {
    return this.http.post<ReponseAuth>(`${API_URL}/auth/inscription`, donnees).pipe(
      tap((r) => this.ouvrirSession(r)),
      map((r) => r.utilisateur),
    );
  }

  connexion(donnees: DonneesConnexion): Observable<Utilisateur> {
    return this.http.post<ReponseAuth>(`${API_URL}/auth/connexion`, donnees).pipe(
      tap((r) => this.ouvrirSession(r)),
      map((r) => r.utilisateur),
    );
  }

  /** Revalide la session au démarrage de l'application. */
  rafraichirProfil(): Observable<Utilisateur | null> {
    if (!this.jeton()) return of(null);
    return this.http.get<Utilisateur>(`${API_URL}/auth/moi`).pipe(
      tap((u) => this.definirUtilisateur(u)),
      catchError(() => {
        this.fermerSession();
        return of(null);
      }),
    );
  }

  definirUtilisateur(u: Utilisateur): void {
    this.utilisateurCourant.set(u);
    ecrire(CLE_UTILISATEUR, JSON.stringify(u));
  }

  deconnexion(redirection = true): void {
    this.fermerSession();
    if (redirection) void this.router.navigate(['/']);
  }

  private ouvrirSession(r: ReponseAuth): void {
    this.jeton.set(r.token);
    ecrire(CLE_JETON, r.token);
    this.definirUtilisateur(r.utilisateur);
  }

  private fermerSession(): void {
    this.jeton.set(null);
    this.utilisateurCourant.set(null);
    ecrire(CLE_JETON, null);
    ecrire(CLE_UTILISATEUR, null);
  }

  private lireUtilisateur(): Utilisateur | null {
    const brut = lire(CLE_UTILISATEUR);
    if (!brut) return null;
    try {
      return JSON.parse(brut) as Utilisateur;
    } catch {
      return null;
    }
  }
}
