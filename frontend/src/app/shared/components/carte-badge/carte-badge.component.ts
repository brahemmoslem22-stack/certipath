import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import type { BadgeUtilisateur } from '../../../core/models/exam.model';
import { IconeComponent } from '../icone/icone.component';

/** Correspondance entre l'icône stockée en base et l'icône affichée. */
const ICONES_BADGES: Record<string, string> = {
  star: 'star',
  map: 'map',
  flame: 'flame',
  target: 'target',
  trophy: 'trophy',
  award: 'award',
  cloud: 'cloud',
};

@Component({
  selector: 'cp-carte-badge',
  standalone: true,
  imports: [DatePipe, IconeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="badge" [class.obtenu]="badge().obtenu" [attr.title]="badge().description">
      <span class="medaille" [class.alt]="alterne()">
        @if (badge().obtenu) {
          <cp-icone [nom]="icone()" [taille]="24" />
        } @else {
          <cp-icone nom="cadenas" [taille]="18" />
        }
      </span>
      <span class="nom">{{ badge().nom }}</span>
      <span class="etat">
        @if (badge().obtenu && badge().dateObtention) {
          Obtenu le {{ badge().dateObtention | date: 'd MMM y' : '' : 'fr' }}
        } @else {
          {{ badge().description }}
        }
      </span>
    </div>
  `,
  styles: [
    `
      .badge {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
        text-align: center;
      }
      .medaille {
        width: 56px;
        height: 56px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        border: 2px dashed #8a94a3;
        color: #6a7179;
        background: transparent;
      }
      .obtenu .medaille {
        border: none;
        background: #3cc8b4;
        color: #0f1b2d;
      }
      .obtenu .medaille.alt {
        background: #f2994a;
      }
      .nom {
        font-family: 'Space Grotesk', Arial, sans-serif;
        font-weight: 600;
        font-size: 0.9rem;
        color: #0f1b2d;
      }
      .etat {
        font-size: 0.78rem;
        color: #6a7179;
        line-height: 1.3;
      }
    `,
  ],
})
export class CarteBadgeComponent {
  readonly badge = input.required<BadgeUtilisateur>();
  protected readonly icone = computed(() => ICONES_BADGES[this.badge().icone] ?? 'award');
  protected readonly alterne = computed(() => this.badge().id % 2 === 0);
}
