import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { toObservable, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe, DecimalPipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { catchError, of, switchMap, tap } from 'rxjs';
import { ParcoursService } from '../../core/services/parcours.service';
import { NotificationService } from '../../core/services/notification.service';
import { messageErreur } from '../../core/services/api';
import { LIBELLES_DOMAINE, LIBELLES_NIVEAU, LIBELLES_TYPE_RESSOURCE } from '../../core/models/certification.model';
import type { EtapeAffichee, Parcours, StatutEtape } from '../../core/models/parcours.model';
import { FeuilleDeRouteComponent } from '../../shared/components/feuille-de-route/feuille-de-route.component';
import { JaugePreparationComponent } from '../../shared/components/jauge-preparation/jauge-preparation.component';
import { IconeComponent } from '../../shared/components/icone/icone.component';

import { SqueletteComponent } from '../../shared/components/squelette/squelette.component';

import { EtatVideComponent } from '../../shared/components/etat-vide/etat-vide.component';

@Component({
  selector: 'cp-parcours',
  standalone: true,
  imports: [
    EtatVideComponent,
    SqueletteComponent,
    RouterLink,
    DecimalPipe,
    DatePipe,
    FeuilleDeRouteComponent,
    JaugePreparationComponent,
    IconeComponent,
  ],
  templateUrl: './parcours.component.html',
  styleUrl: './parcours.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ParcoursComponent {
  readonly id = input.required<string>();

  private readonly service = inject(ParcoursService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);

  protected readonly parcours = signal<Parcours | null>(null);
  protected readonly erreur = signal<string | null>(null);
  protected readonly etapeOccupee = signal<number | null>(null);
  protected readonly confirmationSuppression = signal(false);

  protected readonly libellesDomaine = LIBELLES_DOMAINE;
  protected readonly libellesNiveau = LIBELLES_NIVEAU;
  protected readonly libellesType = LIBELLES_TYPE_RESSOURCE;

  protected readonly etapesAffichees = computed<EtapeAffichee[]>(() => {
    const p = this.parcours();
    if (!p) return [];
    return p.etapes.map((e) => ({
      id: e.id,
      ordre: e.ordre,
      certificationId: e.certificationId,
      nom: e.certification.nom,
      code: e.certification.code,
      niveau: e.certification.niveau,
      coutTND: e.certification.coutTND,
      // La durée affichée tient compte du temps de révision choisi
      dureeMois: Math.max(0.5, Math.round(((e.certification.dureeMois * 6) / p.heuresSemaine) * 10) / 10),
      statut: e.statut,
      scorePreparation: e.scorePreparation,
      nbQuestions: e.certification._count?.questions ?? 0,
    }));
  });

  protected readonly etapeEnCours = computed(
    () => this.parcours()?.etapes.find((e) => e.statut === 'EN_PREPARATION') ?? null,
  );
  protected readonly nbReussies = computed(
    () => this.parcours()?.etapes.filter((e) => e.statut === 'REUSSIE').length ?? 0,
  );
  protected readonly termine = computed(() => {
    const p = this.parcours();
    return !!p && p.etapes.length > 0 && this.nbReussies() === p.etapes.length;
  });

  constructor() {
    toObservable(this.id)
      .pipe(
        tap(() => this.erreur.set(null)),
        switchMap((id) =>
          this.service.detail(Number(id)).pipe(
            catchError((err) => {
              this.erreur.set(messageErreur(err, 'Parcours introuvable.'));
              return of(null);
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((p) => this.parcours.set(p));
  }

  protected changerStatut(etape: EtapeAffichee, statut: StatutEtape): void {
    const p = this.parcours();
    if (!p || etape.id === null) return;
    this.etapeOccupee.set(etape.id);
    this.service.changerStatut(p.id, etape.id, statut).subscribe({
      next: (r) => {
        this.parcours.set(r.parcours);
        this.etapeOccupee.set(null);
        if (statut === 'REUSSIE') this.notifications.succes('Bravo !', `${etape.nom} est validée.`);
        this.notifications.badges(r.nouveauxBadges);
      },
      error: (err) => {
        this.etapeOccupee.set(null);
        this.notifications.erreur('Mise à jour impossible', messageErreur(err));
      },
    });
  }

  protected supprimer(): void {
    const p = this.parcours();
    if (!p) return;
    this.service.supprimer(p.id).subscribe({
      next: () => {
        this.notifications.succes('Parcours supprimé');
        void this.router.navigate(['/tableau-de-bord']);
      },
      error: (err) => this.notifications.erreur('Suppression impossible', messageErreur(err)),
    });
  }

  protected formatMois(m: number): string {
    return String(Math.round(m * 10) / 10).replace('.', ',');
  }
}
