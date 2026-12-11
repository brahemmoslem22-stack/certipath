import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Cercle de progression du score de préparation (ex. « 72 % »). */
@Component({
  selector: 'cp-jauge-preparation',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="jauge"
      [style.width.px]="taille()"
      [style.height.px]="taille()"
      role="meter"
      aria-valuemin="0"
      aria-valuemax="100"
      [attr.aria-valuenow]="valeurBornee()"
      [attr.aria-label]="libelle() + ' : ' + valeurBornee() + ' %'"
    >
      <svg [attr.width]="taille()" [attr.height]="taille()" viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r="50" fill="none" [attr.stroke]="sombre() ? '#2B3D57' : '#E2E0D8'" stroke-width="11" />
        <circle
          cx="60"
          cy="60"
          r="50"
          fill="none"
          [attr.stroke]="couleur()"
          stroke-width="11"
          stroke-linecap="round"
          [attr.stroke-dasharray]="circonference"
          [attr.stroke-dashoffset]="decalage()"
          transform="rotate(-90 60 60)"
          class="arc"
        />
      </svg>
      <div class="centre" [class.sombre]="sombre()">
        <span class="valeur" [style.font-size.px]="taille() * 0.22">{{ valeurBornee() }} %</span>
        @if (sousTitre()) {
          <span class="sous-titre">{{ sousTitre() }}</span>
        }
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: inline-block;
      }
      .jauge {
        position: relative;
      }
      .arc {
        transition: stroke-dashoffset 0.8s ease;
      }
      .centre {
        position: absolute;
        inset: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        color: #0f1b2d;
        text-align: center;
      }
      .centre.sombre {
        color: #f6f5f0;
      }
      .valeur {
        font-family: 'Space Grotesk', Arial, sans-serif;
        font-weight: 700;
        line-height: 1;
      }
      .sous-titre {
        font-size: 0.75rem;
        opacity: 0.8;
        margin-top: 4px;
        max-width: 70%;
      }
    `,
  ],
})
export class JaugePreparationComponent {
  readonly valeur = input.required<number>();
  readonly taille = input<number>(140);
  readonly sombre = input<boolean>(false);
  readonly libelle = input<string>('Score de préparation');
  readonly sousTitre = input<string>('');

  protected readonly circonference = 2 * Math.PI * 50;
  protected readonly valeurBornee = computed(() => Math.max(0, Math.min(100, Math.round(this.valeur()))));
  protected readonly decalage = computed(() => this.circonference * (1 - this.valeurBornee() / 100));
  /** Orange tant que le seuil de 80 % n'est pas atteint, turquoise ensuite. */
  protected readonly couleur = computed(() => (this.valeurBornee() >= 80 ? '#3CC8B4' : '#F2994A'));
}
