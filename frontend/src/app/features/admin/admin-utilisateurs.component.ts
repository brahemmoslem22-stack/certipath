import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, debounceTime } from 'rxjs';
import { AdminService } from './admin.service';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { messageErreur } from '../../core/services/api';
import { LIBELLES_ROLE, type Role } from '../../core/models/user.model';
import type { PageResultat } from '../../core/models/certification.model';
import type { UtilisateurAdmin } from './admin.models';
import { IconeComponent } from '../../shared/components/icone/icone.component';

@Component({
  selector: 'cp-admin-utilisateurs',
  standalone: true,
  imports: [DatePipe, FormsModule, IconeComponent],
  styleUrl: './admin.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="entete-admin">
      <h1>Utilisateurs</h1>
      <input
        type="search"
        class="saisie"
        style="max-width: 300px"
        placeholder="Nom ou e-mail…"
        [ngModel]="recherche()"
        (ngModelChange)="rechercher($event)"
        aria-label="Rechercher un utilisateur"
      />
    </div>

    @if (page(); as p) {
      <p class="petit">{{ p.total }} compte{{ p.total > 1 ? 's' : '' }}</p>
      <div class="tableau-defilant">
        <table class="tableau">
          <thead>
            <tr>
              <th>Nom</th>
              <th>E-mail</th>
              <th>École</th>
              <th>Inscription</th>
              <th>Activité</th>
              <th>Rôle</th>
              <th><span class="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            @for (u of p.items; track u.id) {
              <tr>
                <td>
                  <strong>{{ u.nom }}</strong>
                </td>
                <td>{{ u.email }}</td>
                <td>{{ u.ecole || '—' }}</td>
                <td>{{ u.dateCreation | date: 'd MMM y' : '' : 'fr' }}</td>
                <td class="petit">{{ u.nbParcours }} parcours · {{ u.nbTentatives }} examens</td>
                <td>
                  <select
                    class="saisie"
                    [ngModel]="u.role"
                    (ngModelChange)="changerRole(u, $event)"
                    [disabled]="u.id === moi()"
                    [attr.aria-label]="'Rôle de ' + u.nom"
                  >
                    @for (r of roles; track r) {
                      <option [value]="r">{{ libellesRole[r] }}</option>
                    }
                  </select>
                </td>
                <td>
                  @if (u.id !== moi()) {
                    <button
                      type="button"
                      class="btn-icone danger"
                      (click)="supprimer(u)"
                      [attr.aria-label]="'Supprimer ' + u.nom"
                    >
                      <cp-icone nom="corbeille" [taille]="16" />
                    </button>
                  }
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="7" class="vide">Aucun utilisateur trouvé.</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      @if (p.pages > 1) {
        <div class="pagination">
          <button
            type="button"
            class="btn btn-contour btn-petit"
            [disabled]="p.page <= 1"
            (click)="charger(p.page - 1)"
          >
            Précédente
          </button>
          <span>Page {{ p.page }} / {{ p.pages }}</span>
          <button
            type="button"
            class="btn btn-contour btn-petit"
            [disabled]="p.page >= p.pages"
            (click)="charger(p.page + 1)"
          >
            Suivante
          </button>
        </div>
      }
    } @else {
      <div class="chargement"></div>
    }
  `,
  styles: [
    `
      .pagination {
        display: flex;
        gap: 12px;
        align-items: center;
        justify-content: center;
        margin-top: 16px;
      }
      td .saisie {
        min-height: 36px;
        padding: 4px 8px;
      }
    `,
  ],
})
export class AdminUtilisateursComponent {
  private readonly service = inject(AdminService);
  private readonly notifications = inject(NotificationService);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly page = signal<PageResultat<UtilisateurAdmin> | null>(null);
  protected readonly recherche = signal('');
  protected readonly libellesRole = LIBELLES_ROLE;
  protected readonly roles = Object.keys(LIBELLES_ROLE) as Role[];
  protected readonly moi = () => this.auth.utilisateur()?.id;
  private readonly saisie$ = new Subject<string>();

  constructor() {
    this.charger(1);
    this.saisie$.pipe(debounceTime(300), takeUntilDestroyed(this.destroyRef)).subscribe(() => this.charger(1));
  }

  protected rechercher(q: string): void {
    this.recherche.set(q);
    this.saisie$.next(q);
  }

  protected charger(numero: number): void {
    this.service.utilisateurs(numero, this.recherche().trim() || undefined).subscribe({
      next: (p) => this.page.set(p),
      error: (err) => this.notifications.erreur('Chargement impossible', messageErreur(err)),
    });
  }

  protected changerRole(u: UtilisateurAdmin, role: Role): void {
    this.service.changerRole(u.id, role).subscribe({
      next: () => {
        this.notifications.succes('Rôle mis à jour', `${u.nom} : ${LIBELLES_ROLE[role]}`);
        this.charger(this.page()?.page ?? 1);
      },
      error: (err) => {
        this.notifications.erreur('Action impossible', messageErreur(err));
        this.charger(this.page()?.page ?? 1);
      },
    });
  }

  protected supprimer(u: UtilisateurAdmin): void {
    if (!window.confirm(`Supprimer le compte de ${u.nom} et toutes ses données ?`)) return;
    this.service.supprimerUtilisateur(u.id).subscribe({
      next: () => {
        this.notifications.succes('Compte supprimé');
        this.charger(this.page()?.page ?? 1);
      },
      error: (err) => this.notifications.erreur('Suppression impossible', messageErreur(err)),
    });
  }
}
