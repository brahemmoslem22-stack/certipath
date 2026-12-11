import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { LIBELLES_NIVEAU } from '../../../core/models/certification.model';
import { LIBELLES_STATUT, type EtapeAffichee } from '../../../core/models/parcours.model';
import { IconeComponent } from '../icone/icone.component';

/** Frise du parcours : étapes reliées par un tracé en pointillés (motif signature). */
@Component({
  selector: 'cp-feuille-de-route',
  standalone: true,
  imports: [RouterLink, DecimalPipe, IconeComponent],
  templateUrl: './feuille-de-route.component.html',
  styleUrl: './feuille-de-route.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FeuilleDeRouteComponent {
  readonly etapes = input.required<EtapeAffichee[]>();
  /** Affiche les actions (valider une étape, examen blanc). */
  readonly interactif = input<boolean>(false);
  /** Identifiant de l'étape en cours de mise à jour (désactive ses boutons). */
  readonly etapeOccupee = input<number | null>(null);

  readonly marquerReussie = output<EtapeAffichee>();
  readonly annulerReussite = output<EtapeAffichee>();

  protected readonly libellesStatut = LIBELLES_STATUT;
  protected readonly libellesNiveau = LIBELLES_NIVEAU;

  /** Pourcentage de la frise parcouru (étapes réussies). */
  protected readonly avancement = computed(() => {
    const liste = this.etapes();
    if (liste.length <= 1) return liste.some((e) => e.statut === 'REUSSIE') ? 100 : 0;
    const reussies = liste.filter((e) => e.statut === 'REUSSIE').length;
    return Math.min(100, (reussies / (liste.length - 1)) * 100);
  });

  protected formatDuree(mois: number): string {
    if (mois < 1) return `${Math.round(mois * 4)} semaines`;
    const arrondi = Math.round(mois * 10) / 10;
    return `${String(arrondi).replace('.', ',')} mois`;
  }
}
