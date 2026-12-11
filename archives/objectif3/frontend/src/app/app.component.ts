import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { EnTeteComponent } from './shared/components/en-tete/en-tete.component';
import { PiedDePageComponent } from './shared/components/pied-de-page/pied-de-page.component';
import { IconeComponent } from './shared/components/icone/icone.component';
import { NotificationService } from './core/services/notification.service';

@Component({
  selector: 'cp-root',
  standalone: true,
  imports: [RouterOutlet, EnTeteComponent, PiedDePageComponent, IconeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <cp-en-tete />
    <main id="contenu" tabindex="-1">
      <router-outlet />
    </main>
    <cp-pied-de-page />

    <div class="notifications" aria-live="polite" aria-atomic="false">
      @for (n of notifications.notifications(); track n.id) {
        <div class="notification" [class]="'n-' + n.type" role="status">
          <cp-icone [nom]="icone(n.type)" [taille]="22" />
          <div class="texte">
            <strong>{{ n.titre }}</strong>
            @if (n.message) { <span>{{ n.message }}</span> }
          </div>
          <button type="button" (click)="notifications.fermer(n.id)" aria-label="Fermer la notification">
            <cp-icone nom="fermer" [taille]="16" />
          </button>
        </div>
      }
    </div>
  `,
  styles: [
    `
      main { display: block; outline: none; }
      .notifications {
        position: fixed; right: 16px; bottom: 16px; z-index: 100;
        display: flex; flex-direction: column; gap: 10px; max-width: min(380px, calc(100vw - 32px));
      }
      .notification {
        display: flex; align-items: flex-start; gap: 12px; padding: 14px 16px;
        border-radius: 14px; background: #0F1B2D; color: #F6F5F0;
        box-shadow: 0 12px 32px rgba(15, 27, 45, 0.25); animation: entree 0.25s ease;
      }
      .n-succes cp-icone { color: #3CC8B4; }
      .n-erreur { background: #FDECEA; color: #7A1A12; }
      .n-badge cp-icone { color: #F2994A; }
      .texte { flex: 1; display: flex; flex-direction: column; gap: 2px; font-size: 0.92rem; }
      .texte strong { font-family: 'Space Grotesk', Arial, sans-serif; }
      button { background: none; border: none; color: inherit; cursor: pointer; opacity: 0.7; padding: 2px; }
      @keyframes entree { from { transform: translateY(12px); opacity: 0; } }
    `,
  ],
})
export class AppComponent {
  protected readonly notifications = inject(NotificationService);

  protected icone(type: string): string {
    return { succes: 'check-cercle', erreur: 'alerte', badge: 'award', info: 'drapeau' }[type] ?? 'drapeau';
  }
}
