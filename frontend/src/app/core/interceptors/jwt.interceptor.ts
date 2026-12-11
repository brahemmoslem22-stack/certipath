import { HttpErrorResponse, type HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { API_URL } from '../services/api';

/**
 * Ajoute le jeton JWT aux appels de l'API et gère l'expiration de session :
 * sur une réponse 401, l'utilisateur est déconnecté et renvoyé vers la connexion.
 */
export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const token = auth.token;
  const versApi = req.url.startsWith(API_URL);

  const requete = token && versApi ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(requete).pipe(
    catchError((err: unknown) => {
      const estConnexion = req.url.includes('/auth/connexion') || req.url.includes('/auth/inscription');
      if (err instanceof HttpErrorResponse && err.status === 401 && token && versApi && !estConnexion) {
        auth.deconnexion(false);
        void router.navigate(['/connexion'], { queryParams: { retour: router.url, expiree: 1 } });
      }
      return throwError(() => err);
    }),
  );
};
