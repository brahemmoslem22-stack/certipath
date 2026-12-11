import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { IconeComponent } from '../icone/icone.component';

/** Message d'état vide ou d'erreur réutilisable ; les actions sont projetées via <ng-content>. */
@Component({
  selector: 'cp-etat-vide',
  standalone: true,
  imports: [IconeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="etat" [class.erreur]="variante() === 'erreur'" [attr.role]="variante() === 'erreur' ? 'alert' : null">
      <span class="icone"><cp-icone [nom]="icone()" [taille]="28" /></span>
      <p class="titre">{{ titre() }}</p>
      @if (message()) {
        <p class="message">{{ message() }}</p>
      }
      <div class="actions"><ng-content /></div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        grid-column: 1 / -1;
      }
      .etat {
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
        gap: 8px;
        padding: 40px 24px;
        background: #fff;
        border: 1px dashed #c7c5bc;
        border-radius: 14px;
      }
      .icone {
        width: 56px;
        height: 56px;
        border-radius: 50%;
        background: #e6f2ef;
        color: #0a6158;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .erreur .icone {
        background: #fdecea;
        color: #b42318;
      }
      .titre {
        font-family: 'Space Grotesk', Arial, sans-serif;
        font-weight: 600;
        font-size: 1.15rem;
        color: #0f1b2d;
        margin: 8px 0 0;
      }
      .message {
        color: #6a7179;
        margin: 0;
        max-width: 460px;
      }
      .actions {
        display: flex;
        gap: 12px;
        flex-wrap: wrap;
        justify-content: center;
        margin-top: 8px;
      }
      .actions:empty {
        display: none;
      }
    `,
  ],
})
export class EtatVideComponent {
  readonly titre = input.required<string>();
  readonly message = input<string>('');
  readonly icone = input<string>('recherche');
  readonly variante = input<'vide' | 'erreur'>('vide');
}
