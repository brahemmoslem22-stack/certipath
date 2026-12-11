import { HttpErrorResponse, HttpParams } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export const API_URL = environment.apiUrl;

/** Extrait un message lisible d'une erreur HTTP renvoyée par l'API. */
export function messageErreur(err: unknown, parDefaut = 'Une erreur est survenue. Réessayez dans un instant.'): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return 'Impossible de joindre le serveur. Vérifiez votre connexion.';
    const corps = err.error as { message?: string; details?: { champ: string; message: string }[] } | null;
    if (corps?.details && Array.isArray(corps.details) && corps.details.length > 0 && corps.details[0].message) {
      return corps.details.map((d) => d.message).join(' · ');
    }
    if (corps?.message) return corps.message;
  }
  return parDefaut;
}

/** Construit des HttpParams en ignorant les valeurs vides ; les tableaux deviennent « a,b ». */
export function versParams(objet: object): HttpParams {
  let params = new HttpParams();
  for (const [cle, valeur] of Object.entries(objet)) {
    if (valeur === undefined || valeur === null || valeur === '') continue;
    if (Array.isArray(valeur)) {
      if (valeur.length > 0) params = params.set(cle, valeur.join(','));
    } else {
      params = params.set(cle, String(valeur));
    }
  }
  return params;
}
