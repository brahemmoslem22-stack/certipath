import { ChangeDetectionStrategy, Component, type OnInit, inject, input, signal } from '@angular/core';
import { type FormArray, FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { AdminService } from './admin.service';
import { NotificationService } from '../../core/services/notification.service';
import { messageErreur } from '../../core/services/api';
import type { CertificationAdmin, QuestionAdmin } from './admin.models';
import { IconeComponent } from '../../shared/components/icone/icone.component';

@Component({
  selector: 'cp-admin-questions',
  standalone: true,
  imports: [ReactiveFormsModule, FormsModule, IconeComponent],
  styleUrl: './admin.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="entete-admin">
      <h1>Questions d’examen</h1>
      <div class="outils">
        <select
          class="saisie"
          [ngModel]="certificationFiltre()"
          (ngModelChange)="changerFiltre($event)"
          aria-label="Filtrer par certification"
        >
          <option [ngValue]="null">Toutes les certifications</option>
          @for (c of certifications(); track c.id) {
            <option [ngValue]="c.id">{{ c.code }} ({{ c._count.questions }})</option>
          }
        </select>
        @if (editionId() === undefined) {
          <button type="button" class="btn btn-principal" (click)="nouvelle()">
            <cp-icone nom="plus" [taille]="18" /> Nouvelle question
          </button>
        }
      </div>
    </div>

    @if (editionId() !== undefined) {
      <form class="carte formulaire-admin" [formGroup]="form" (ngSubmit)="enregistrer()">
        <h2>{{ editionId() ? 'Modifier la question' : 'Nouvelle question' }}</h2>
        <div class="grille-form">
          <div class="champ">
            <label for="certif">Certification</label>
            <select id="certif" class="saisie" formControlName="certificationId">
              @for (c of certifications(); track c.id) {
                <option [ngValue]="c.id">{{ c.code }} — {{ c.nom }}</option>
              }
            </select>
          </div>
          <div class="champ">
            <label for="theme">Thème</label
            ><input id="theme" class="saisie" formControlName="domaineSujet" placeholder="ex. Sécurité" />
          </div>
          <div class="champ pleine">
            <label for="intitule">Intitulé</label
            ><textarea id="intitule" class="saisie" formControlName="intitule"></textarea>
          </div>
          <div class="champ pleine" formArrayName="options">
            <span style="font-weight: 500; color: #0F1B2D">Options (cochez la bonne réponse)</span>
            @for (o of options.controls; track o; let i = $index) {
              <div class="option-ligne" [formGroupName]="i">
                <input
                  type="radio"
                  name="bonne"
                  [checked]="o.value.estCorrecte"
                  (change)="definirBonne(i)"
                  [attr.aria-label]="'Option ' + (i + 1) + ' correcte'"
                />
                <input class="saisie" formControlName="texte" [attr.aria-label]="'Texte de l’option ' + (i + 1)" />
                <button
                  type="button"
                  class="btn-icone danger"
                  (click)="retirerOption(i)"
                  [disabled]="options.length <= 2"
                  aria-label="Retirer l’option"
                >
                  <cp-icone nom="fermer" [taille]="16" />
                </button>
              </div>
            }
            @if (options.length < 6) {
              <button
                type="button"
                class="btn btn-fantome btn-petit"
                style="align-self: flex-start"
                (click)="ajouterOption()"
              >
                <cp-icone nom="plus" [taille]="16" /> Ajouter une option
              </button>
            }
          </div>
          <div class="champ pleine">
            <label for="expl">Explication de la bonne réponse</label
            ><textarea id="expl" class="saisie" formControlName="explications"></textarea>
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

    @if (questions(); as l) {
      <p class="petit">{{ l.length }} question{{ l.length > 1 ? 's' : '' }}</p>
      <div class="tableau-defilant">
        <table class="tableau">
          <thead>
            <tr>
              <th>Certification</th>
              <th>Thème</th>
              <th>Intitulé</th>
              <th>Bonne réponse</th>
              <th><span class="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            @for (q of l; track q.id) {
              <tr>
                <td>
                  <strong>{{ q.certification.code }}</strong>
                </td>
                <td>{{ q.domaineSujet }}</td>
                <td>{{ q.intitule }}</td>
                <td class="petit">{{ bonneReponse(q) }}</td>
                <td class="actions-ligne">
                  <button type="button" class="btn-icone" (click)="modifier(q)" aria-label="Modifier la question">
                    <cp-icone nom="crayon" [taille]="16" />
                  </button>
                  <button
                    type="button"
                    class="btn-icone danger"
                    (click)="supprimer(q)"
                    aria-label="Supprimer la question"
                  >
                    <cp-icone nom="corbeille" [taille]="16" />
                  </button>
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="5" class="vide">Aucune question pour ce filtre.</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    } @else {
      <div class="chargement"></div>
    }
  `,
  styles: [
    `
      .option-ligne {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-top: 6px;
      }
      .option-ligne input[type='radio'] {
        width: 20px;
        height: 20px;
        accent-color: #0e7c70;
      }
    `,
  ],
})
export class AdminQuestionsComponent implements OnInit {
  /** ?certificationId= (lien depuis la vue d'ensemble) */
  readonly certificationId = input<string | undefined>();

  private readonly service = inject(AdminService);
  private readonly notifications = inject(NotificationService);
  private readonly fb = inject(FormBuilder);

  protected readonly certifications = signal<CertificationAdmin[]>([]);
  protected readonly questions = signal<QuestionAdmin[] | null>(null);
  protected readonly certificationFiltre = signal<number | null>(null);
  protected readonly editionId = signal<number | null | undefined>(undefined);
  protected readonly envoi = signal(false);
  protected readonly erreurForm = signal<string | null>(null);

  protected readonly form = this.fb.group({
    certificationId: this.fb.control<number | null>(null, Validators.required),
    domaineSujet: this.fb.nonNullable.control('', [Validators.required, Validators.minLength(2)]),
    intitule: this.fb.nonNullable.control('', [Validators.required, Validators.minLength(5)]),
    explications: this.fb.nonNullable.control('', [Validators.required, Validators.minLength(5)]),
    options: this.fb.array([this.creerOption(true), this.creerOption(false)]),
  });

  protected get options(): FormArray {
    return this.form.controls.options;
  }

  ngOnInit(): void {
    const id = Number(this.certificationId());
    if (Number.isInteger(id) && id > 0) this.certificationFiltre.set(id);
    this.service.certifications().subscribe({ next: (c) => this.certifications.set(c) });
    this.chargerQuestions();
  }

  private creerOption(estCorrecte: boolean, texte = '') {
    return this.fb.nonNullable.group({ texte: [texte, Validators.required], estCorrecte: [estCorrecte] });
  }

  private chargerQuestions(): void {
    this.questions.set(null);
    this.service.questions(this.certificationFiltre() ?? undefined).subscribe({
      next: (q) => this.questions.set(q),
      error: (err) => {
        this.questions.set([]);
        this.notifications.erreur('Chargement impossible', messageErreur(err));
      },
    });
  }

  protected changerFiltre(id: number | null): void {
    this.certificationFiltre.set(id);
    this.chargerQuestions();
  }

  protected bonneReponse(q: QuestionAdmin): string {
    return q.options.find((o) => o.estCorrecte)?.texte ?? '—';
  }

  private remplirOptions(options: { texte: string; estCorrecte: boolean }[]): void {
    this.options.clear();
    for (const o of options) this.options.push(this.creerOption(o.estCorrecte, o.texte));
  }

  protected nouvelle(): void {
    this.form.reset({
      certificationId: this.certificationFiltre() ?? this.certifications()[0]?.id ?? null,
      domaineSujet: '',
      intitule: '',
      explications: '',
    });
    this.remplirOptions([
      { texte: '', estCorrecte: true },
      { texte: '', estCorrecte: false },
      { texte: '', estCorrecte: false },
      { texte: '', estCorrecte: false },
    ]);
    this.erreurForm.set(null);
    this.editionId.set(null);
  }

  protected modifier(q: QuestionAdmin): void {
    this.form.patchValue({
      certificationId: q.certificationId,
      domaineSujet: q.domaineSujet,
      intitule: q.intitule,
      explications: q.explications,
    });
    this.remplirOptions(q.options.map((o) => ({ texte: o.texte, estCorrecte: o.estCorrecte })));
    this.erreurForm.set(null);
    this.editionId.set(q.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected definirBonne(index: number): void {
    this.options.controls.forEach((c, i) => c.patchValue({ estCorrecte: i === index }));
  }

  protected ajouterOption(): void {
    this.options.push(this.creerOption(false));
  }

  protected retirerOption(index: number): void {
    const etaitBonne = this.options.at(index).value.estCorrecte;
    this.options.removeAt(index);
    if (etaitBonne) this.definirBonne(0);
  }

  protected enregistrer(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.erreurForm.set('Complétez l’intitulé, le thème, l’explication et toutes les options.');
      return;
    }
    const v = this.form.getRawValue();
    const id = this.editionId() ?? undefined;
    this.envoi.set(true);
    this.service
      .enregistrerQuestion(
        {
          certificationId: v.certificationId as number,
          domaineSujet: v.domaineSujet,
          intitule: v.intitule,
          explications: v.explications,
          options: (v.options as { texte: string; estCorrecte: boolean }[]).map((o) => ({
            texte: o.texte,
            estCorrecte: o.estCorrecte,
          })),
        },
        id,
      )
      .subscribe({
        next: () => {
          this.envoi.set(false);
          this.editionId.set(undefined);
          this.notifications.succes(id ? 'Question modifiée' : 'Question ajoutée');
          this.chargerQuestions();
          this.service.certifications().subscribe({ next: (c) => this.certifications.set(c) });
        },
        error: (err) => {
          this.envoi.set(false);
          this.erreurForm.set(messageErreur(err));
        },
      });
  }

  protected supprimer(q: QuestionAdmin): void {
    if (!window.confirm('Supprimer cette question ?')) return;
    this.service.supprimerQuestion(q.id).subscribe({
      next: () => {
        this.notifications.succes('Question supprimée');
        this.chargerQuestions();
      },
      error: (err) => this.notifications.erreur('Suppression impossible', messageErreur(err)),
    });
  }
}
