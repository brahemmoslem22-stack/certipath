import { Injectable, signal } from '@angular/core';
import type { Badge } from '../models/exam.model';

export interface Notification {
  id: number;
  type: 'succes' | 'erreur' | 'info' | 'badge';
  titre: string;
  message?: string;
}

/** Messages éphémères (toasts) affichés en bas de l'écran. */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private compteur = 0;
  readonly notifications = signal<Notification[]>([]);

  afficher(type: Notification['type'], titre: string, message?: string, dureeMs = 5000): void {
    const id = ++this.compteur;
    this.notifications.update((liste) => [...liste, { id, type, titre, message }]);
    setTimeout(() => this.fermer(id), dureeMs);
  }

  succes(titre: string, message?: string): void {
    this.afficher('succes', titre, message);
  }

  erreur(titre: string, message?: string): void {
    this.afficher('erreur', titre, message, 7000);
  }

  badges(badges: Badge[]): void {
    for (const b of badges) this.afficher('badge', `Nouveau badge : ${b.nom}`, b.description, 7000);
  }

  fermer(id: number): void {
    this.notifications.update((liste) => liste.filter((n) => n.id !== id));
  }
}
