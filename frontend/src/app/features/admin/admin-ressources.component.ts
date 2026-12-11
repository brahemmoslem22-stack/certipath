import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { AdminService } from './admin.service';
import { NotificationService } from '../../core/services/notification.service';
import { messageErreur } from '../../core/services/api';
import { LIBELLES_TYPE_RESSOURCE, type TypeRessource } from '../../core/models/certification.model';
import type { CertificationAdmin, RessourceAdmin } from './admin.models';
import { IconeComponent } from '../../shared/components/icone/icone.component';

@Component({
  selector: 'cp-admin-ressources',
  standalone: true,
  imports: [ReactiveFormsModule, IconeComponent],
  styleUrl: './admin.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="entete-admin">
      <h1>Ressources</h1>
      @if (editionId() === undefined) {
        <button type="button" class="btn btn-principal" (click)="nouvelle()">
          <cp-icone nom="plus" [taille]="18" /> Nouvelle ressource
        </button>
      }
    </div>

    @if (editionId() !== undefined) {
      <form class="carte formulaire-admin" [formGroup]="form" (ngSubmit)="enregistrer()">
        <h2>{{ editionId() ? 'Modifier la ressource' : 'Nouvelle ressource' }}</h2>
        <div class="grille-form">
          <div class="champ">
            <label for="titre">Titre</label><input id="titre" class="saisie" formControlName="titre" />
          </div>
          <div class="champ">
            <label for="type">Type</label>
            <select id="type" class="saisie" formControlName="type">
              @for (t of types; track t) {
                <option [value]="t">{{ libelles[t] }}</option>
              }
            </select>
          </div>
          <div class="champ">
            <label for="certif">Certification liée</label>
            <select id="certif" class="saisie" formControlName="certificationId">
              <option [ngValue]="null">Aucune (ressource générale)</option>
              @for (c of certifications(); track c.id) {
                <option [ngValue]="c.id">{{ c.code }}</option>
              }
            </select>
          </div>
          <div class="champ pleine">
            <label for="url">URL</label
            ><input id="url" class="saisie" type="url" formControlName="url" placeholder="https://…" />
          </div>
          <div class="champ pleine">
            <label for="desc">Description</label
            ><textarea id="desc" class="saisie" formControlName="description"></textarea>
          </div>
          <div class="champ pleine">
            <label for="lieu">Localisation en Tunisie</label>
            <input
              id="lieu"
              class="saisie"
              formControlName="localisationTunisie"
              placeholder="ex. Tunis, Sfax, en ligne…"
            />
            <span class="aide">Surtout utile pour les centres d’examen.</span>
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
              <th>Titre</th>
              <th>Type</th>
              <th>Certification</th>
              <th>Lien</th>
              <th><span class="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            @for (r of l; track r.id) {
              <tr>
                <td>
                  <strong>{{ r.titre }}</strong
                  ><br /><span class="petit">{{ r.localisationTunisie }}</span>
                </td>
                <td>{{ libelles[r.type] }}</td>
                <td>{{ r.certification?.code ?? '—' }}</td>
                <td><a [href]="r.url" target="_blank" rel="noopener noreferrer">Ouvrir</a></td>
                <td class="actions-ligne">
                  <button
                    type="button"
                    class="btn-icone"
                    (click)="modifier(r)"
                    [attr.aria-label]="'Modifier ' + r.titre"
                  >
                    <cp-icone nom="crayon" [taille]="16" />
                  </button>
                  <button
                    type="button"
                    class="btn-icone danger"
                    (click)="supprimer(r)"
                    [attr.aria-label]="'Supprimer ' + r.titre"
                  >
                    <cp-icone nom="corbeille" [taille]="16" />
                  </button>
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="5" class="vide">Aucune ressource.</td>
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
export class AdminRessourcesComponent {
  private readonly service = inject(AdminService);
  private readonly notifications = inject(NotificationService);
  private readonly fb = inject(FormBuilder);

  protected readonly liste = signal<RessourceAdmin[] | null>(null);
  protected readonly certifications = signal<CertificationAdmin[]>([]);
  protected readonly editionId = signal<number | null | undefined>(undefined);
  protected readonly envoi = signal(false);
  protected readonly erreurForm = signal<string | null>(null);

  protected readonly libelles = LIBELLES_TYPE_RESSOURCE;
  protected readonly types = Object.keys(LIBELLES_TYPE_RESSOURCE) as TypeRessource[];

  protected readonly form = this.fb.group({
    titre: this.fb.nonNullable.control('', [Validators.required, Validators.minLength(2)]),
    type: this.fb.nonNullable.control<TypeRessource>('COURS_GRATUIT'),
    certificationId: this.fb.control<number | null>(null),
    url: this.fb.nonNullable.control('', [Validators.required, Validators.pattern(/^https?:\/\/.+/)]),
    description: this.fb.nonNullable.control('', [Validators.required, Validators.minLength(5)]),
    localisationTunisie: this.fb.control<string | null>(''),
  });

  constructor() {
    this.charger();
  }

  private charger(): void {
    forkJoin({ ressources: this.service.ressources(), certifs: this.service.certifications() }).subscribe({
      next: ({ ressources, certifs }) => {
        this.liste.set(ressources);
        this.certifications.set(certifs);
      },
      error: (err) => this.notifications.erreur('Chargement impossible', messageErreur(err)),
    });
  }

  protected nouvelle(): void {
    this.form.reset({
      titre: '',
      type: 'COURS_GRATUIT',
      certificationId: null,
      url: '',
      description: '',
      localisationTunisie: '',
    });
    this.erreurForm.set(null);
    this.editionId.set(null);
  }

  protected modifier(r: RessourceAdmin): void {
    this.form.setValue({
      titre: r.titre,
      type: r.type,
      certificationId: r.certificationId,
      url: r.url,
      description: r.description,
      localisationTunisie: r.localisationTunisie ?? '',
    });
    this.erreurForm.set(null);
    this.editionId.set(r.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected enregistrer(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.erreurForm.set('Vérifiez le titre, l’URL (https://…) et la description.');
      return;
    }
    const v = this.form.getRawValue();
    const id = this.editionId() ?? undefined;
    this.envoi.set(true);
    this.service.enregistrerRessource({ ...v, localisationTunisie: v.localisationTunisie || null }, id).subscribe({
      next: () => {
        this.envoi.set(false);
        this.editionId.set(undefined);
        this.notifications.succes(id ? 'Ressource modifiée' : 'Ressource ajoutée');
        this.charger();
      },
      error: (err) => {
        this.envoi.set(false);
        this.erreurForm.set(messageErreur(err));
      },
    });
  }

  protected supprimer(r: RessourceAdmin): void {
    if (!window.confirm(`Supprimer « ${r.titre} » ?`)) return;
    this.service.supprimerRessource(r.id).subscribe({
      next: () => {
        this.notifications.succes('Ressource supprimée');
        this.charger();
      },
      error: (err) => this.notifications.erreur('Suppression impossible', messageErreur(err)),
    });
  }
}
