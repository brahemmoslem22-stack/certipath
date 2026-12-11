import { Injectable } from '@angular/core';
import { type PreloadingStrategy, type Route } from '@angular/router';
import { type Observable, EMPTY, timer, switchMap } from 'rxjs';

/**
 * Précharge en arrière-plan les pages marquées `data: { precharger: true }`,
 * 2 secondes après le chargement initial et seulement si la connexion le permet.
 * Résultat : la navigation vers ces pages devient instantanée, sans alourdir le premier affichage.
 */
@Injectable({ providedIn: 'root' })
export class PrechargementStrategy implements PreloadingStrategy {
  preload(route: Route, charger: () => Observable<unknown>): Observable<unknown> {
    if (!route.data?.['precharger'] || this.connexionLimitee()) return EMPTY;
    return timer(2000).pipe(switchMap(() => charger()));
  }

  private connexionLimitee(): boolean {
    const connexion = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } })
      .connection;
    return !!connexion && (connexion.saveData === true || /2g/.test(connexion.effectiveType ?? ''));
  }
}
