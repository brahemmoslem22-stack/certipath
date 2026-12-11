import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'cp-introuvable',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="conteneur page">
      <div class="etat-vide carte">
        <p class="code">404</p>
        <h1>Ce chemin ne mène nulle part</h1>
        <p>La page demandée n’existe pas ou a été déplacée.</p>
        <div class="actions">
          <a routerLink="/" class="btn btn-principal">Retour à l’accueil</a>
          <a routerLink="/certifications" class="btn btn-contour">Voir le catalogue</a>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .code {
        font-family: 'Space Grotesk', Arial, sans-serif;
        font-size: 4rem;
        font-weight: 700;
        color: #f2994a;
        margin: 0;
      }
      .actions {
        display: flex;
        gap: 12px;
        justify-content: center;
        flex-wrap: wrap;
        margin-top: 24px;
      }
    `,
  ],
})
export class IntrouvableComponent {}
