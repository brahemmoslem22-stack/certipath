import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { AdminService } from './admin.service';
import { NotificationService } from '../../core/services/notification.service';
import { messageErreur } from '../../core/services/api';
import type { AvisAdmin } from './admin.models';

type Statut = 'en_attente' | 'valides' | 'tous';

@Component({
  selector: 'cp-admin-avis',
  standalone: true,
  imports: [DatePipe],
  styleUrl: './admin.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="entete-admin"><h1>Modération des avis</h1></div>
    <div class="onglets" role="tablist">
      @for (o of onglets; track o.cle) {
        <button type="button" role="tab" [attr.aria-selected]="statut() === o.cle" (click)="choisir(o.cle)">
          {{ o.libelle }}
        </button>
      }
    </div>

    @if (liste(); as l) {
      @for (a of l; track a.id) {
        <article class="carte avis">
          <header>
            <strong>{{ a.certification.code }}</strong>
            <span class="petit"
              >par {{ a.utilisateur.nom }} ({{ a.utilisateur.email }}) ·
              {{ a.dateCreation | date: 'd MMM y, HH:mm' : '' : 'fr' }}</span
            >
            <span class="pastille" [class.p-reussie]="a.estValide" [class.p-alerte]="!a.estValide">{{
              a.estValide ? 'Publié' : 'En attente'
            }}</span>
          </header>
          <p><strong>Difficulté :</strong> {{ a.note }}/5</p>
          <p>{{ a.commentaire }}</p>
          @if (a.conseils) {
            <p class="petit"><strong>Conseil :</strong> {{ a.conseils }}</p>
          }
          <div class="actions-ligne">
            @if (!a.estValide) {
              <button type="button" class="btn btn-secondaire btn-petit" (click)="valider(a, true)">Publier</button>
            } @else {
              <button type="button" class="btn btn-contour btn-petit" (click)="valider(a, false)">Dépublier</button>
            }
            <button type="button" class="btn btn-danger btn-petit" (click)="supprimer(a)">Supprimer</button>
          </div>
        </article>
      } @empty {
        <p class="vide carte">Aucun avis dans cette catégorie.</p>
      }
    } @else {
      <div class="chargement"></div>
    }
  `,
  styles: [
    `
      .avis {
        margin-bottom: 12px;
      }
      .avis header {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        align-items: center;
        margin-bottom: 8px;
      }
      .avis header .pastille {
        margin-left: auto;
      }
      .avis p {
        margin-bottom: 6px;
      }
    `,
  ],
})
export class AdminAvisComponent {
  private readonly service = inject(AdminService);
  private readonly notifications = inject(NotificationService);

  protected readonly statut = signal<Statut>('en_attente');
  protected readonly liste = signal<AvisAdmin[] | null>(null);
  protected readonly onglets: { cle: Statut; libelle: string }[] = [
    { cle: 'en_attente', libelle: 'En attente' },
    { cle: 'valides', libelle: 'Publiés' },
    { cle: 'tous', libelle: 'Tous' },
  ];

  constructor() {
    this.charger();
  }

  protected choisir(s: Statut): void {
    this.statut.set(s);
    this.charger();
  }

  private charger(): void {
    this.liste.set(null);
    this.service.avis(this.statut()).subscribe({
      next: (a) => this.liste.set(a),
      error: (err) => {
        this.liste.set([]);
        this.notifications.erreur('Chargement impossible', messageErreur(err));
      },
    });
  }

  protected valider(a: AvisAdmin, estValide: boolean): void {
    this.service.validerAvis(a.id, estValide).subscribe({
      next: () => {
        this.notifications.succes(estValide ? 'Avis publié' : 'Avis dépublié');
        this.charger();
      },
      error: (err) => this.notifications.erreur('Action impossible', messageErreur(err)),
    });
  }

  protected supprimer(a: AvisAdmin): void {
    if (!window.confirm('Supprimer définitivement cet avis ?')) return;
    this.service.supprimerAvis(a.id).subscribe({
      next: () => {
        this.notifications.succes('Avis supprimé');
        this.charger();
      },
      error: (err) => this.notifications.erreur('Suppression impossible', messageErreur(err)),
    });
  }
}
