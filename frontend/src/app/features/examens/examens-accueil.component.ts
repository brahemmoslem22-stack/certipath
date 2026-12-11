import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CertificationService } from '../../core/services/certification.service';
import { ExamService } from '../../core/services/exam.service';
import { AuthService } from '../../core/services/auth.service';
import { messageErreur } from '../../core/services/api';
import type { Certification } from '../../core/models/certification.model';
import type { Tentative } from '../../core/models/exam.model';
import { CarteCertificationComponent } from '../../shared/components/carte-certification/carte-certification.component';

/** Liste des certifications disposant d'une banque de questions. */
import { SqueletteComponent } from '../../shared/components/squelette/squelette.component';

import { EtatVideComponent } from '../../shared/components/etat-vide/etat-vide.component';

@Component({
  selector: 'cp-examens-accueil',
  standalone: true,
  imports: [EtatVideComponent, SqueletteComponent, RouterLink, DatePipe, CarteCertificationComponent],
  template: `
    <div class="conteneur page">
      <header class="entete-page">
        <span class="surtitre">Examens blancs</span>
        <h1>Entraînez-vous dans les conditions de l’examen</h1>
        <p class="texte-attenue">
          Questions chronométrées, correction détaillée et score de préparation mis à jour après chaque tentative.
          @if (!auth.estConnecte()) {
            <a routerLink="/connexion" [queryParams]="{ retour: '/examens' }">Connectez-vous</a> pour passer un examen.
          }
        </p>
      </header>

      @if (erreur()) {
        <p class="alerte a-erreur">{{ erreur() }}</p>
      }

      @if (certifications(); as liste) {
        <h2 class="sr-only">Examens disponibles</h2>
        <div class="grille g-3 apparition">
          @for (c of liste; track c.id) {
            <cp-carte-certification [certification]="c" destination="examen" />
          } @empty {
            <cp-etat-vide icone="livre" titre="Aucun examen blanc disponible pour le moment" />
          }
        </div>
      } @else {
        <div class="grille g-3"><cp-squelette type="carte" [nombre]="3" /></div>
      }

      @if (historique().length > 0) {
        <section class="historique">
          <h2>Mes dernières tentatives</h2>
          <div class="tableau-defilant">
            <table class="tableau">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Certification</th>
                  <th>Score</th>
                  <th>Durée</th>
                  <th><span class="sr-only">Action</span></th>
                </tr>
              </thead>
              <tbody>
                @for (t of historique(); track t.id) {
                  <tr>
                    <td>{{ t.datePassage | date: 'd MMM y, HH:mm' : '' : 'fr' }}</td>
                    <td>{{ t.certification.nom }}</td>
                    <td>
                      <strong [class.reussi]="t.scorePourcentage >= 80">{{ t.scorePourcentage }} %</strong>
                    </td>
                    <td>{{ minutes(t.dureeSecondes) }}</td>
                    <td><a [routerLink]="['/examens', t.certificationId]">Repasser</a></td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>
      }
    </div>
  `,
  styles: [
    `
      .historique {
        margin-top: 48px;
      }
      .reussi {
        color: #0e7c70;
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExamensAccueilComponent {
  private readonly certifService = inject(CertificationService);
  private readonly examService = inject(ExamService);
  protected readonly auth = inject(AuthService);

  protected readonly certifications = signal<Certification[] | null>(null);
  protected readonly historique = signal<Tentative[]>([]);
  protected readonly erreur = signal<string | null>(null);

  constructor() {
    this.certifService.lister({ avecExamen: true, limite: 50, tri: 'populaire' }).subscribe({
      next: (p) => this.certifications.set(p.items),
      error: (err) => {
        this.erreur.set(messageErreur(err));
        this.certifications.set([]);
      },
    });
    if (this.auth.estConnecte()) {
      this.examService
        .historique()
        .subscribe({ next: (h) => this.historique.set(h.slice(0, 10)), error: () => this.historique.set([]) });
    }
  }

  protected minutes(s: number): string {
    const m = Math.floor(s / 60);
    return `${m} min ${String(s % 60).padStart(2, '0')} s`;
  }
}
