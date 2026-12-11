import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ExamService } from '../../core/services/exam.service';
import { ParcoursService } from '../../core/services/parcours.service';
import { messageErreur } from '../../core/services/api';
import { LIBELLES_DOMAINE } from '../../core/models/certification.model';
import type { TableauDeBord } from '../../core/models/exam.model';
import type { EtapeAffichee, ResumeParcours } from '../../core/models/parcours.model';
import { FeuilleDeRouteComponent } from '../../shared/components/feuille-de-route/feuille-de-route.component';
import { JaugePreparationComponent } from '../../shared/components/jauge-preparation/jauge-preparation.component';
import { CarteBadgeComponent } from '../../shared/components/carte-badge/carte-badge.component';
import { IconeComponent } from '../../shared/components/icone/icone.component';

interface Barre {
  x: number;
  y: number;
  hauteur: number;
  score: number;
  libelle: string;
  derniere: boolean;
}

import { SqueletteComponent } from '../../shared/components/squelette/squelette.component';

import { EtatVideComponent } from '../../shared/components/etat-vide/etat-vide.component';

@Component({
  selector: 'cp-tableau-de-bord',
  standalone: true,
  imports: [
    EtatVideComponent,
    SqueletteComponent,
    RouterLink,
    DatePipe,
    DecimalPipe,
    FeuilleDeRouteComponent,
    JaugePreparationComponent,
    CarteBadgeComponent,
    IconeComponent,
  ],
  templateUrl: './tableau-de-bord.component.html',
  styleUrl: './tableau-de-bord.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TableauDeBordComponent {
  private readonly examService = inject(ExamService);
  private readonly parcoursService = inject(ParcoursService);

  protected readonly donnees = signal<TableauDeBord | null>(null);
  protected readonly parcours = signal<ResumeParcours[]>([]);
  protected readonly erreur = signal<string | null>(null);

  protected readonly libellesDomaine = LIBELLES_DOMAINE;

  protected readonly prenom = computed(() => this.donnees()?.utilisateur.nom.split(' ')[0] ?? '');

  protected readonly etapes = computed<EtapeAffichee[]>(() => {
    const p = this.donnees()?.parcoursActif;
    if (!p) return [];
    return p.etapes.map((e) => ({
      id: e.id,
      ordre: e.ordre,
      certificationId: e.certificationId,
      nom: e.certification.nom,
      code: e.certification.code,
      niveau: e.certification.niveau,
      coutTND: e.certification.coutTND,
      dureeMois: Math.max(0.5, Math.round(((e.certification.dureeMois * 6) / p.heuresSemaine) * 10) / 10),
      statut: e.statut,
      scorePreparation: e.scorePreparation,
      nbQuestions: null,
    }));
  });

  protected readonly messageMotivation = computed(() => {
    const d = this.donnees();
    if (!d) return '';
    if (!d.parcoursActif) return 'Générez votre premier parcours pour commencer.';
    const e = d.etapeEnCours;
    if (!e) return 'Toutes les certifications de votre parcours sont validées. Bravo !';
    const manque = 80 - e.scorePreparation;
    return manque > 0
      ? `Plus que ${manque} points pour atteindre 80 % de préparation sur ${e.nom}.`
      : `Vous êtes prêt pour ${e.nom} : réservez votre examen !`;
  });

  /** Diagramme en barres des derniers scores (SVG 320 × 180). */
  protected readonly barres = computed<Barre[]>(() => {
    const points = this.donnees()?.evolution.points ?? [];
    const largeur = 280;
    const pas = points.length ? largeur / points.length : 0;
    const barre = Math.min(40, pas * 0.64);
    const hauteurUtile = 130;
    return points.map((p, i) => {
      const hauteur = Math.max(4, (p.score / 100) * hauteurUtile);
      return {
        x: 32 + i * pas + (pas - barre) / 2,
        y: 150 - hauteur,
        hauteur,
        score: p.score,
        libelle: new Date(p.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }),
        derniere: i === points.length - 1,
      };
    });
  });
  protected readonly largeurBarre = computed(() => {
    const n = this.donnees()?.evolution.points.length ?? 0;
    return n ? Math.min(40, (280 / n) * 0.64) : 0;
  });

  protected readonly libelleGraphique = computed(
    () =>
      'Scores des derniers examens blancs : ' +
      this.barres()
        .map((b) => `${b.score} %`)
        .join(', '),
  );

  protected readonly badgesObtenus = computed(() => this.donnees()?.badges.filter((b) => b.obtenu).length ?? 0);

  constructor() {
    this.charger();
  }

  protected charger(): void {
    this.erreur.set(null);
    forkJoin({ tableau: this.examService.tableauDeBord(), parcours: this.parcoursService.mesParcours() }).subscribe({
      next: ({ tableau, parcours }) => {
        this.donnees.set(tableau);
        this.parcours.set(parcours);
      },
      error: (err) => this.erreur.set(messageErreur(err)),
    });
  }

  protected heures(minutes: number): string {
    if (minutes < 60) return `${minutes} min`;
    return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`;
  }
}
