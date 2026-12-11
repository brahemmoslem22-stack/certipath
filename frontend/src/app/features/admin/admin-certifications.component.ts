import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { AdminService } from './admin.service';
import { NotificationService } from '../../core/services/notification.service';
import { messageErreur } from '../../core/services/api';
import { LIBELLES_DOMAINE, LIBELLES_NIVEAU, type Domaine, type Niveau } from '../../core/models/certification.model';
import type { CertificationAdmin, EditeurAdmin } from './admin.models';
import { IconeComponent } from '../../shared/components/icone/icone.component';

@Component({
  selector: 'cp-admin-certifications',
  standalone: true,
  imports: [ReactiveFormsModule, FormsModule, DecimalPipe, IconeComponent],
  styleUrl: './admin.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="entete-admin">
      <h1>Certifications</h1>
      <div class="outils">
        <input
          type="search"
          class="saisie"
          placeholder="Filtrer…"
          [ngModel]="filtre()"
          (ngModelChange)="filtre.set($event)"
          aria-label="Filtrer les certifications"
        />
        @if (editionId() === undefined) {
          <button type="button" class="btn btn-principal" (click)="nouvelle()">
            <cp-icone nom="plus" [taille]="18" /> Nouvelle
          </button>
        }
      </div>
    </div>

    @if (editionId() !== undefined) {
      <form class="carte formulaire-admin" [formGroup]="form" (ngSubmit)="enregistrer()">
        <h2>{{ editionId() ? 'Modifier la certification' : 'Nouvelle certification' }}</h2>
        <div class="grille-form">
          <div class="champ"><label for="nom">Nom</label><input id="nom" class="saisie" formControlName="nom" /></div>
          <div class="champ">
            <label for="code">Code</label
            ><input id="code" class="saisie" formControlName="code" placeholder="ex. SAA-C03" />
          </div>
          <div class="champ">
            <label for="editeur">Éditeur</label>
            <select id="editeur" class="saisie" formControlName="editeurId">
              @for (e of editeurs(); track e.id) {
                <option [ngValue]="e.id">{{ e.nom }}</option>
              }
            </select>
          </div>
          <div class="champ">
            <label for="niveau">Niveau</label>
            <select id="niveau" class="saisie" formControlName="niveau">
              @for (n of niveaux; track n) {
                <option [value]="n">{{ libellesNiveau[n] }}</option>
              }
            </select>
          </div>
          <div class="champ">
            <label for="domaine">Domaine</label>
            <select id="domaine" class="saisie" formControlName="domaine">
              @for (d of domaines; track d) {
                <option [value]="d">{{ libellesDomaine[d] }}</option>
              }
            </select>
          </div>
          <div class="champ">
            <label for="cout">Coût estimé (TND)</label
            ><input id="cout" class="saisie" type="number" min="0" formControlName="coutTND" />
          </div>
          <div class="champ">
            <label for="duree">Préparation (mois, à 6 h/sem)</label
            ><input id="duree" class="saisie" type="number" min="0.5" step="0.5" formControlName="dureeMois" />
          </div>
          <div class="champ">
            <label for="validite">Validité (années)</label>
            <input id="validite" class="saisie" type="number" min="1" max="10" formControlName="validiteAns" />
            <span class="aide">Laisser vide si la certification n’expire pas.</span>
          </div>
          <div class="champ pleine">
            <label for="description">Description</label
            ><textarea id="description" class="saisie" formControlName="description"></textarea>
          </div>
          <div class="champ pleine">
            <span id="lbl-prerequis" style="font-weight: 500; color: #0F1B2D"
              >Prérequis (certifications à valider avant)</span
            >
            <div class="multi" role="group" aria-labelledby="lbl-prerequis">
              @for (c of candidatsPrerequis(); track c.id) {
                <label class="case"
                  ><input type="checkbox" [checked]="prerequis().includes(c.id)" (change)="basculerPrerequis(c.id)" />
                  {{ c.code }} — {{ c.nom }}</label
                >
              }
            </div>
          </div>
        </div>
        @if (erreurForm()) {
          <p class="alerte a-erreur">{{ erreurForm() }}</p>
        }
        <div class="actions">
          <button type="submit" class="btn btn-secondaire" [disabled]="envoi()">Enregistrer</button>
          <button type="button" class="btn btn-fantome" (click)="annuler()">Annuler</button>
        </div>
      </form>
    }

    @if (liste(); as l) {
      <div class="tableau-defilant">
        <table class="tableau">
          <thead>
            <tr>
              <th>Code</th>
              <th>Nom</th>
              <th>Éditeur</th>
              <th>Niveau</th>
              <th>Coût</th>
              <th>Questions</th>
              <th><span class="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            @for (c of filtrees(); track c.id) {
              <tr>
                <td>
                  <strong>{{ c.code }}</strong>
                </td>
                <td>
                  {{ c.nom }}<br /><span class="petit"
                    >{{ libellesDomaine[c.domaine] }} · {{ c.prerequisIds.length }} prérequis</span
                  >
                </td>
                <td>{{ c.editeur.nom }}</td>
                <td>{{ libellesNiveau[c.niveau] }}</td>
                <td>{{ c.coutTND | number: '1.0-0' : 'fr' }} TND</td>
                <td>{{ c._count.questions }}</td>
                <td class="actions-ligne">
                  <button
                    type="button"
                    class="btn-icone"
                    (click)="modifier(c)"
                    [attr.aria-label]="'Modifier ' + c.code"
                  >
                    <cp-icone nom="crayon" [taille]="16" />
                  </button>
                  <button
                    type="button"
                    class="btn-icone danger"
                    (click)="supprimer(c)"
                    [attr.aria-label]="'Supprimer ' + c.code"
                  >
                    <cp-icone nom="corbeille" [taille]="16" />
                  </button>
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="7" class="vide">Aucune certification.</td>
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
export class AdminCertificationsComponent {
  private readonly service = inject(AdminService);
  private readonly notifications = inject(NotificationService);
  private readonly fb = inject(FormBuilder);

  protected readonly liste = signal<CertificationAdmin[] | null>(null);
  protected readonly editeurs = signal<EditeurAdmin[]>([]);
  protected readonly filtre = signal('');
  /** undefined = pas de formulaire, null = création, nombre = modification. */
  protected readonly editionId = signal<number | null | undefined>(undefined);
  protected readonly prerequis = signal<number[]>([]);
  protected readonly envoi = signal(false);
  protected readonly erreurForm = signal<string | null>(null);

  protected readonly libellesNiveau = LIBELLES_NIVEAU;
  protected readonly libellesDomaine = LIBELLES_DOMAINE;
  protected readonly niveaux = Object.keys(LIBELLES_NIVEAU) as Niveau[];
  protected readonly domaines = Object.keys(LIBELLES_DOMAINE) as Domaine[];

  protected readonly form = this.fb.group({
    nom: this.fb.nonNullable.control('', [Validators.required, Validators.minLength(2)]),
    code: this.fb.nonNullable.control('', [Validators.required, Validators.minLength(2)]),
    editeurId: this.fb.control<number | null>(null, Validators.required),
    niveau: this.fb.nonNullable.control<Niveau>('DEBUTANT'),
    domaine: this.fb.nonNullable.control<Domaine>('CLOUD'),
    coutTND: this.fb.nonNullable.control(0, [Validators.required, Validators.min(0)]),
    dureeMois: this.fb.nonNullable.control(1, [Validators.required, Validators.min(0.5)]),
    validiteAns: this.fb.control<number | null>(3),
    description: this.fb.nonNullable.control('', [Validators.required, Validators.minLength(10)]),
  });

  protected readonly filtrees = computed(() => {
    const q = this.filtre().trim().toLowerCase();
    const l = this.liste() ?? [];
    return q ? l.filter((c) => c.nom.toLowerCase().includes(q) || c.code.toLowerCase().includes(q)) : l;
  });

  protected readonly candidatsPrerequis = computed(() => (this.liste() ?? []).filter((c) => c.id !== this.editionId()));

  constructor() {
    this.charger();
  }

  private charger(): void {
    forkJoin({ certifs: this.service.certifications(), editeurs: this.service.editeurs() }).subscribe({
      next: ({ certifs, editeurs }) => {
        this.liste.set(certifs);
        this.editeurs.set(editeurs);
      },
      error: (err) => this.notifications.erreur('Chargement impossible', messageErreur(err)),
    });
  }

  protected nouvelle(): void {
    this.form.reset({
      nom: '',
      code: '',
      editeurId: this.editeurs()[0]?.id ?? null,
      niveau: 'DEBUTANT',
      domaine: 'CLOUD',
      coutTND: 0,
      dureeMois: 1,
      validiteAns: 3,
      description: '',
    });
    this.prerequis.set([]);
    this.erreurForm.set(null);
    this.editionId.set(null);
  }

  protected modifier(c: CertificationAdmin): void {
    this.form.setValue({
      nom: c.nom,
      code: c.code,
      editeurId: c.editeurId,
      niveau: c.niveau,
      domaine: c.domaine,
      coutTND: c.coutTND,
      dureeMois: c.dureeMois,
      validiteAns: c.validiteAns,
      description: c.description,
    });
    this.prerequis.set([...c.prerequisIds]);
    this.erreurForm.set(null);
    this.editionId.set(c.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected annuler(): void {
    this.editionId.set(undefined);
  }

  protected basculerPrerequis(id: number): void {
    this.prerequis.update((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));
  }

  protected enregistrer(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.erreurForm.set('Vérifiez les champs obligatoires.');
      return;
    }
    const v = this.form.getRawValue();
    this.envoi.set(true);
    this.erreurForm.set(null);
    const id = this.editionId() ?? undefined;
    this.service
      .enregistrerCertification(
        {
          ...v,
          editeurId: v.editeurId as number,
          validiteAns: v.validiteAns === null || (v.validiteAns as unknown) === '' ? null : Number(v.validiteAns),
          prerequisIds: this.prerequis(),
        },
        id,
      )
      .subscribe({
        next: () => {
          this.envoi.set(false);
          this.editionId.set(undefined);
          this.notifications.succes(id ? 'Certification modifiée' : 'Certification créée');
          this.charger();
        },
        error: (err) => {
          this.envoi.set(false);
          this.erreurForm.set(messageErreur(err));
        },
      });
  }

  protected supprimer(c: CertificationAdmin): void {
    if (
      !window.confirm(
        `Supprimer « ${c.nom} » ? Ses questions, ressources liées et étapes de parcours seront aussi supprimées.`,
      )
    )
      return;
    this.service.supprimerCertification(c.id).subscribe({
      next: () => {
        this.notifications.succes('Certification supprimée');
        this.charger();
      },
      error: (err) => this.notifications.erreur('Suppression impossible', messageErreur(err)),
    });
  }
}
