import { inject } from '@angular/core';
import { type CanActivateFn, type CanMatchFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

function verifierAdmin(url: string) {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.estConnecte()) return router.createUrlTree(['/connexion'], { queryParams: { retour: url } });
  if (auth.estAdmin()) return true;
  return router.createUrlTree(['/tableau-de-bord']);
}

/** Réservé au rôle ADMIN (l'API vérifie aussi le rôle à chaque requête). */
export const adminGuard: CanActivateFn = (_route, state) => verifierAdmin(state.url);

/** Variante pour canMatch : le module admin n'est même pas téléchargé sans le rôle. */
export const adminMatchGuard: CanMatchFn = (_route, segments) =>
  verifierAdmin('/' + segments.map((s) => s.path).join('/'));
