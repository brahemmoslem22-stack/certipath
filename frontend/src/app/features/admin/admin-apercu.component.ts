import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminService } from './admin.service';
import { messageErreur } from '../../core/services/api';
import type { StatistiquesAdmin } from './admin.models';

@Component({
  selector: 'cp-admin-apercu',
  standalone: true,
  imports: [RouterLink],
  styleUrl: './admin.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="entete-admin"><h1>Vue d’ensemble</h1></div>
    @if (erreur()) {
      <p class="alerte a-erreur">{{ erreur() }}</p>
    }
    @if (stats(); as s) {
      <div class="grille g-4">
        <div class="carte">
          <p class="petit">Utilisateurs</p>
          <p class="chiffre">{{ s.utilisateurs }}</p>
        </div>
        <div class="carte">
          <p class="petit">Certifications</p>
          <p class="chiffre">{{ s.certifications }}</p>
        </div>
        <div class="carte">
          <p class="petit">Questions d’examen</p>
          <p class="chiffre">{{ s.questions }}</p>
        </div>
        <div class="carte">
          <p class="petit">Ressources</p>
          <p class="chiffre">{{ s.ressources }}</p>
        </div>
        <div class="carte">
          <p class="petit">Parcours générés</p>
          <p class="chiffre">{{ s.parcours }}</p>
        </div>
        <div class="carte">
          <p class="petit">Examens passés</p>
          <p class="chiffre">{{ s.tentatives }}</p>
        </div>
        <div class="carte">
          <p class="petit">Score moyen</p>
          <p class="chiffre">{{ s.scoreMoyen === null ? '—' : s.scoreMoyen + ' %' }}</p>
        </div>
        <a class="carte lien-carte" routerLink="/admin/avis">
          <p class="petit">Avis à modérer</p>
          <p class="chiffre" [class.alerte-chiffre]="s.avisEnAttente > 0">{{ s.avisEnAttente }}</p>
        </a>
        <a class="carte lien-carte" routerLink="/admin/messages">
          <p class="petit">Messages à traiter</p>
          <p class="chiffre" [class.alerte-chiffre]="s.messagesATraiter > 0">{{ s.messagesATraiter }}</p>
        </a>
      </div>
      @if (s.certificationsSansQuestions.length > 0) {
        <div class="carte" style="margin-top: 24px">
          <h2 style="font-size: 1.15rem">
            Certifications sans examen blanc ({{ s.certificationsSansQuestions.length }})
          </h2>
          <p class="petit">Ajoutez des questions pour proposer un examen blanc sur ces certifications.</p>
          <div class="liste-codes">
            @for (c of s.certificationsSansQuestions; track c.id) {
              <a class="pastille p-contour" routerLink="/admin/questions" [queryParams]="{ certificationId: c.id }">{{
                c.code
              }}</a>
            }
          </div>
        </div>
      }
    } @else if (!erreur()) {
      <div class="chargement"></div>
    }
  `,
  styles: [
    `
      .chiffre {
        font-family: 'Space Grotesk', Arial, sans-serif;
        font-size: 2rem;
        font-weight: 700;
        color: #0f1b2d;
        margin: 0;
      }
      .alerte-chiffre {
        color: #c26a1e;
      }
      .lien-carte:hover {
        text-decoration: none;
        border-color: #3cc8b4;
      }
      .liste-codes {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
    `,
  ],
})
export class AdminApercuComponent {
  private readonly service = inject(AdminService);
  protected readonly stats = signal<StatistiquesAdmin | null>(null);
  protected readonly erreur = signal<string | null>(null);

  constructor() {
    this.service.statistiques().subscribe({
      next: (s) => this.stats.set(s),
      error: (err) => this.erreur.set(messageErreur(err)),
    });
  }
}
