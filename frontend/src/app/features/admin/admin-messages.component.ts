import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { API_URL, versParams } from '../../core/services/api';
import { NotificationService } from '../../core/services/notification.service';
import { messageErreur } from '../../core/services/api';
import { LIBELLES_SUJET, type SujetContact } from '../../core/services/contact.service';

interface MessageAdmin {
  id: number;
  nom: string;
  email: string;
  sujet: SujetContact;
  message: string;
  traite: boolean;
  dateCreation: string;
}

type Statut = 'a_traiter' | 'traites' | 'tous';

@Component({
  selector: 'cp-admin-messages',
  standalone: true,
  imports: [DatePipe],
  styleUrl: './admin.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="entete-admin"><h1>Messages de contact</h1></div>
    <div class="onglets" role="tablist">
      @for (o of onglets; track o.cle) {
        <button type="button" role="tab" [attr.aria-selected]="statut() === o.cle" (click)="choisir(o.cle)">
          {{ o.libelle }}
        </button>
      }
    </div>

    @if (liste(); as l) {
      @for (m of l; track m.id) {
        <article class="carte message" [class.traite]="m.traite">
          <header>
            <strong>{{ libellesSujet[m.sujet] }}</strong>
            <span class="petit"
              >{{ m.nom }} · <a [href]="'mailto:' + m.email">{{ m.email }}</a> ·
              {{ m.dateCreation | date: 'd MMM y, HH:mm' : '' : 'fr' }}</span
            >
            <span class="pastille" [class.p-reussie]="m.traite" [class.p-alerte]="!m.traite">{{
              m.traite ? 'Traité' : 'À traiter'
            }}</span>
          </header>
          <p>{{ m.message }}</p>
          <div class="actions-ligne">
            <a
              class="btn btn-secondaire btn-petit"
              [href]="'mailto:' + m.email + '?subject=' + encoder('Re : ' + libellesSujet[m.sujet])"
              >Répondre</a
            >
            <button type="button" class="btn btn-contour btn-petit" (click)="marquer(m, !m.traite)">
              {{ m.traite ? 'Marquer à traiter' : 'Marquer traité' }}
            </button>
            <button type="button" class="btn btn-danger btn-petit" (click)="supprimer(m)">Supprimer</button>
          </div>
        </article>
      } @empty {
        <p class="vide carte">Aucun message dans cette catégorie.</p>
      }
    } @else {
      <div class="chargement"></div>
    }
  `,
  styles: [
    `
      .message {
        margin-bottom: 12px;
      }
      .message.traite {
        opacity: 0.75;
      }
      .message header {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        align-items: center;
        margin-bottom: 8px;
      }
      .message header .pastille {
        margin-left: auto;
      }
      .message p {
        white-space: pre-line;
      }
    `,
  ],
})
export class AdminMessagesComponent {
  private readonly http = inject(HttpClient);
  private readonly notifications = inject(NotificationService);

  protected readonly statut = signal<Statut>('a_traiter');
  protected readonly liste = signal<MessageAdmin[] | null>(null);
  protected readonly libellesSujet = LIBELLES_SUJET;
  protected readonly onglets: { cle: Statut; libelle: string }[] = [
    { cle: 'a_traiter', libelle: 'À traiter' },
    { cle: 'traites', libelle: 'Traités' },
    { cle: 'tous', libelle: 'Tous' },
  ];

  constructor() {
    this.charger();
  }

  protected encoder(texte: string): string {
    return encodeURIComponent(texte);
  }

  protected choisir(s: Statut): void {
    this.statut.set(s);
    this.charger();
  }

  private charger(): void {
    this.liste.set(null);
    this.http
      .get<MessageAdmin[]>(`${API_URL}/admin/messages`, { params: versParams({ statut: this.statut() }) })
      .subscribe({
        next: (m) => this.liste.set(m),
        error: (err) => {
          this.liste.set([]);
          this.notifications.erreur('Chargement impossible', messageErreur(err));
        },
      });
  }

  protected marquer(m: MessageAdmin, traite: boolean): void {
    this.http.patch(`${API_URL}/admin/messages/${m.id}`, { traite }).subscribe({
      next: () => this.charger(),
      error: (err) => this.notifications.erreur('Action impossible', messageErreur(err)),
    });
  }

  protected supprimer(m: MessageAdmin): void {
    if (!window.confirm('Supprimer ce message ?')) return;
    this.http.delete(`${API_URL}/admin/messages/${m.id}`).subscribe({
      next: () => {
        this.notifications.succes('Message supprimé');
        this.charger();
      },
      error: (err) => this.notifications.erreur('Suppression impossible', messageErreur(err)),
    });
  }
}
