import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { IconeComponent } from '../../shared/components/icone/icone.component';

@Component({
  selector: 'cp-admin-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, IconeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="admin">
      <nav class="menu" aria-label="Back-office">
        <p class="titre">Back-office</p>
        @for (l of liens; track l.chemin) {
          <a
            [routerLink]="l.chemin"
            routerLinkActive="actif"
            [routerLinkActiveOptions]="{ exact: l.chemin === '/admin' }"
          >
            <cp-icone [nom]="l.icone" [taille]="18" /> {{ l.libelle }}
          </a>
        }
      </nav>
      <section class="contenu"><router-outlet /></section>
    </div>
  `,
  styles: [
    `
      .admin {
        display: grid;
        grid-template-columns: 230px 1fr;
        min-height: calc(100vh - 68px);
      }
      .menu {
        background: #0f1b2d;
        padding: 24px 14px;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .titre {
        font-family: 'Space Grotesk', Arial, sans-serif;
        color: #3cc8b4;
        font-weight: 600;
        letter-spacing: 0.14em;
        text-transform: uppercase;
        font-size: 0.8rem;
        margin: 0 10px 12px;
      }
      .menu a {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 10px 12px;
        border-radius: 8px;
        color: #c9d4e3;
        font-weight: 500;
      }
      .menu a:hover {
        background: #17283f;
        text-decoration: none;
        color: #f6f5f0;
      }
      .menu a.actif {
        background: #17283f;
        color: #3cc8b4;
        border-left: 3px solid #3cc8b4;
      }
      .contenu {
        padding: 32px;
        min-width: 0;
      }
      @media (max-width: 1024px) {
        .admin {
          grid-template-columns: 1fr;
        }
        .menu {
          flex-direction: row;
          overflow-x: auto;
          padding: 12px;
        }
        .titre {
          display: none;
        }
        .menu a {
          white-space: nowrap;
        }
        .contenu {
          padding: 20px 16px;
        }
      }
    `,
  ],
})
export class AdminLayoutComponent {
  protected readonly liens = [
    { chemin: '/admin', libelle: 'Vue d’ensemble', icone: 'tableau' },
    { chemin: '/admin/certifications', libelle: 'Certifications', icone: 'award' },
    { chemin: '/admin/questions', libelle: 'Questions', icone: 'livre' },
    { chemin: '/admin/ressources', libelle: 'Ressources', icone: 'cadeau' },
    { chemin: '/admin/avis', libelle: 'Avis', icone: 'star' },
    { chemin: '/admin/messages', libelle: 'Messages', icone: 'livre' },
    { chemin: '/admin/utilisateurs', libelle: 'Utilisateurs', icone: 'utilisateur' },
    { chemin: '/admin/editeurs', libelle: 'Éditeurs', icone: 'reglages' },
  ];
}
