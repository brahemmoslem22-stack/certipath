import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AdminService } from './admin.service';
import { NotificationService } from '../../core/services/notification.service';
import { messageErreur } from '../../core/services/api';
import type { EditeurAdmin } from './admin.models';
import { IconeComponent } from '../../shared/components/icone/icone.component';

@Component({
  selector: 'cp-admin-editeurs',
  standalone: true,
  imports: [ReactiveFormsModule, IconeComponent],
  styleUrl: './admin.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="entete-admin">
      <h1>Éditeurs</h1>
      @if (editionId() === undefined) {
        <button type="button" class="btn btn-principal" (click)="nouveau()">
          <cp-icone nom="plus" [taille]="18" /> Nouvel éditeur
        </button>
      }
    </div>

    @if (editionId() !== undefined) {
      <form class="carte formulaire-admin" [formGroup]="form" (ngSubmit)="enregistrer()">
        <h2>{{ editionId() ? 'Modifier l’éditeur' : 'Nouvel éditeur' }}</h2>
        <div class="grille-form">
          <div class="champ"><label for="nom">Nom</label><input id="nom" class="saisie" formControlName="nom" /></div>
          <div class="champ">
            <label for="site">Site officiel</label
            ><input id="site" class="saisie" type="url" formControlName="siteWeb" placeholder="https://…" />
          </div>
          <div class="champ">
            <label for="logo">URL du logo</label
            ><input id="logo" class="saisie" type="url" formControlName="logoUrl" placeholder="https://…" />
          </div>
        </div>
        @if (erreurForm()) {
          <p class="alerte a-erreur">{{ erreurForm() }}</p>
        }
        <div class="actions">
          <button type="submit" class="btn btn-secondaire" [disabled]="envoi()">Enregistrer</button>
          <button type="button" class="btn btn-fantome" (click)="editionId.set(undefined)">Annuler</button>
        </div>
      </form>
    }

    @if (liste(); as l) {
      <div class="tableau-defilant">
        <table class="tableau">
          <thead>
            <tr>
              <th>Nom</th>
              <th>Site</th>
              <th>Certifications</th>
              <th><span class="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            @for (e of l; track e.id) {
              <tr>
                <td>
                  <strong>{{ e.nom }}</strong>
                </td>
                <td>
                  @if (e.siteWeb) {
                    <a [href]="e.siteWeb" target="_blank" rel="noopener noreferrer">{{ e.siteWeb }}</a>
                  } @else {
                    —
                  }
                </td>
                <td>{{ e._count?.certifications ?? 0 }}</td>
                <td class="actions-ligne">
                  <button type="button" class="btn-icone" (click)="modifier(e)" [attr.aria-label]="'Modifier ' + e.nom">
                    <cp-icone nom="crayon" [taille]="16" />
                  </button>
                  <button
                    type="button"
                    class="btn-icone danger"
                    (click)="supprimer(e)"
                    [attr.aria-label]="'Supprimer ' + e.nom"
                  >
                    <cp-icone nom="corbeille" [taille]="16" />
                  </button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    } @else {
      <div class="chargement"></div>
    }
  `,
})
export class AdminEditeursComponent {
  private readonly service = inject(AdminService);
  private readonly notifications = inject(NotificationService);
  private readonly fb = inject(FormBuilder);

  protected readonly liste = signal<EditeurAdmin[] | null>(null);
  protected readonly editionId = signal<number | null | undefined>(undefined);
  protected readonly envoi = signal(false);
  protected readonly erreurForm = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    nom: ['', [Validators.required, Validators.minLength(2)]],
    siteWeb: [''],
    logoUrl: [''],
  });

  constructor() {
    this.charger();
  }

  private charger(): void {
    this.service.editeurs().subscribe({
      next: (e) => this.liste.set(e),
      error: (err) => this.notifications.erreur('Chargement impossible', messageErreur(err)),
    });
  }

  protected nouveau(): void {
    this.form.reset({ nom: '', siteWeb: '', logoUrl: '' });
    this.erreurForm.set(null);
    this.editionId.set(null);
  }

  protected modifier(e: EditeurAdmin): void {
    this.form.setValue({ nom: e.nom, siteWeb: e.siteWeb ?? '', logoUrl: e.logoUrl ?? '' });
    this.erreurForm.set(null);
    this.editionId.set(e.id);
  }

  protected enregistrer(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const id = this.editionId() ?? undefined;
    this.envoi.set(true);
    this.service
      .enregistrerEditeur({ nom: v.nom, siteWeb: v.siteWeb || null, logoUrl: v.logoUrl || null }, id)
      .subscribe({
        next: () => {
          this.envoi.set(false);
          this.editionId.set(undefined);
          this.notifications.succes(id ? 'Éditeur modifié' : 'Éditeur ajouté');
          this.charger();
        },
        error: (err) => {
          this.envoi.set(false);
          this.erreurForm.set(messageErreur(err));
        },
      });
  }

  protected supprimer(e: EditeurAdmin): void {
    if (!window.confirm(`Supprimer l’éditeur « ${e.nom} » ?`)) return;
    this.service.supprimerEditeur(e.id).subscribe({
      next: () => {
        this.notifications.succes('Éditeur supprimé');
        this.charger();
      },
      error: (err) => this.notifications.erreur('Suppression impossible', messageErreur(err)),
    });
  }
}
