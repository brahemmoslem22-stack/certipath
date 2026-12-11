import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/**
 * Squelettes de chargement : ils occupent la même place que le contenu attendu,
 * ce qui évite les sauts de mise en page (CLS) et rend l'attente plus lisible qu'un simple spinner.
 * L'hôte est en `display: contents` : les blocs s'insèrent directement dans la grille parente.
 */
@Component({
  selector: 'cp-squelette',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="sr-only" role="status">Chargement en cours…</span>
    @switch (type()) {
      @case ('carte') {
        @for (i of elements(); track i) {
          <div class="sq-carte" aria-hidden="true">
            <div class="ligne-haut">
              <span class="squelette-bloc pastille"></span><span class="squelette-bloc court"></span>
            </div>
            <span class="squelette-bloc titre"></span>
            <span class="squelette-bloc moyen"></span>
            <span class="squelette-bloc court bas"></span>
          </div>
        }
      }
      @case ('indicateur') {
        @for (i of elements(); track i) {
          <div class="sq-carte sq-indicateur" aria-hidden="true">
            <span class="squelette-bloc moyen"></span><span class="squelette-bloc chiffre"></span>
          </div>
        }
      }
      @case ('fiche') {
        <div class="sq-fiche" aria-hidden="true">
          <span class="squelette-bloc court"></span>
          <div class="ligne-haut">
            <span class="squelette-bloc logo"></span><span class="squelette-bloc grand-titre"></span>
          </div>
          <div class="ligne-haut">
            @for (i of [1, 2, 3, 4]; track i) {
              <span class="squelette-bloc pastille large"></span>
            }
          </div>
          <span class="squelette-bloc bloc"></span>
        </div>
      }
      @default {
        @for (i of elements(); track i) {
          <span class="squelette-bloc ligne" aria-hidden="true"></span>
        }
      }
    }
  `,
  styles: [
    `
      :host {
        display: contents;
      }
      .sq-carte {
        display: flex;
        flex-direction: column;
        gap: 10px;
        min-height: 150px;
        padding: 16px 24px;
        background: #fff;
        border: 1px solid #e2e0d8;
        border-radius: 14px;
      }
      .sq-indicateur {
        min-height: 92px;
      }
      .ligne-haut {
        display: flex;
        gap: 12px;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
      }
      .pastille {
        width: 70px;
        height: 22px;
        border-radius: 999px;
      }
      .pastille.large {
        width: 150px;
        height: 32px;
      }
      .titre {
        width: 85%;
        height: 20px;
      }
      .grand-titre {
        flex: 1;
        height: 40px;
      }
      .logo {
        width: 60px;
        height: 60px;
        border-radius: 14px;
      }
      .moyen {
        width: 60%;
        height: 14px;
      }
      .court {
        width: 35%;
        height: 14px;
      }
      .chiffre {
        width: 40%;
        height: 32px;
      }
      .bas {
        margin-top: auto;
      }
      .ligne {
        display: block;
        height: 16px;
        margin-bottom: 12px;
      }
      .sq-fiche {
        display: flex;
        flex-direction: column;
        gap: 20px;
      }
      .bloc {
        height: 260px;
        border-radius: 14px;
      }
    `,
  ],
})
export class SqueletteComponent {
  readonly type = input<'carte' | 'indicateur' | 'fiche' | 'ligne'>('carte');
  readonly nombre = input<number>(3);
  protected readonly elements = computed(() => Array.from({ length: this.nombre() }, (_, i) => i));
}
