import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { toObservable, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { catchError, of, switchMap, tap } from 'rxjs';
import { CertificationService } from '../../core/services/certification.service';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { messageErreur } from '../../core/services/api';
import {
  LIBELLES_DOMAINE,
  LIBELLES_NIVEAU,
  LIBELLES_TYPE_RESSOURCE,
  type CertificationDetail,
} from '../../core/models/certification.model';
import { IconeComponent } from '../../shared/components/icone/icone.component';

type Onglet = 'apercu' | 'prerequis' | 'ressources' | 'avis';

import { SqueletteComponent } from '../../shared/components/squelette/squelette.component';

import { EtatVideComponent } from '../../shared/components/etat-vide/etat-vide.component';

@Component({
  selector: 'cp-fiche-certification',
  standalone: true,
  imports: [
    EtatVideComponent,
    SqueletteComponent,
    RouterLink,
    DecimalPipe,
    DatePipe,
    ReactiveFormsModule,
    IconeComponent,
  ],
  templateUrl: './fiche-certification.component.html',
  styleUrl: './fiche-certification.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FicheCertificationComponent {
  /** Paramètre de route :id (liaison automatique withComponentInputBinding). */
  readonly id = input.required<string>();

  private readonly service = inject(CertificationService);
  private readonly titre = inject(Title);
  private readonly notifications = inject(NotificationService);
  protected readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);

  protected readonly certif = signal<CertificationDetail | null>(null);
  protected readonly erreur = signal<string | null>(null);
  protected readonly onglet = signal<Onglet>('apercu');
  protected readonly envoiAvis = signal(false);
  protected readonly avisEnvoye = signal(false);

  protected readonly libellesNiveau = LIBELLES_NIVEAU;
  protected readonly libellesDomaine = LIBELLES_DOMAINE;
  protected readonly libellesType = LIBELLES_TYPE_RESSOURCE;
  protected readonly notes = [1, 2, 3, 4, 5];

  protected readonly onglets: { cle: Onglet; libelle: string }[] = [
    { cle: 'apercu', libelle: 'Aperçu' },
    { cle: 'prerequis', libelle: 'Prérequis' },
    { cle: 'ressources', libelle: 'Ressources' },
    { cle: 'avis', libelle: 'Avis' },
  ];

  protected readonly formAvis = this.fb.nonNullable.group({
    note: [3, [Validators.required, Validators.min(1), Validators.max(5)]],
    commentaire: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(1500)]],
    conseils: ['', [Validators.maxLength(1500)]],
  });

  protected readonly validite = computed(() => {
    const v = this.certif()?.validiteAns;
    if (v === undefined) return '';
    return v === null ? 'Sans expiration' : `${v} an${v > 1 ? 's' : ''}`;
  });

  protected readonly duree = computed(() => {
    const m = this.certif()?.dureeMois ?? 0;
    return `${String(m).replace('.', ',')} mois`;
  });

  constructor() {
    toObservable(this.id)
      .pipe(
        tap(() => {
          this.certif.set(null);
          this.erreur.set(null);
          this.onglet.set('apercu');
          this.avisEnvoye.set(false);
        }),
        switchMap((id) =>
          this.service.detail(Number(id)).pipe(
            catchError((err) => {
              this.erreur.set(messageErreur(err, 'Certification introuvable.'));
              return of(null);
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((c) => {
        this.certif.set(c);
        if (c) this.titre.setTitle(`${c.nom} — CertiPath`);
      });
  }

  protected nbPour(onglet: Onglet): number | null {
    const c = this.certif();
    if (!c) return null;
    if (onglet === 'prerequis') return c.prerequis.length;
    if (onglet === 'ressources') return c.ressources.length;
    if (onglet === 'avis') return c.avis.length;
    return null;
  }

  protected publierAvis(): void {
    const c = this.certif();
    if (!c || this.formAvis.invalid) {
      this.formAvis.markAllAsTouched();
      return;
    }
    this.envoiAvis.set(true);
    const v = this.formAvis.getRawValue();
    this.service
      .publierAvis(c.id, { note: v.note, commentaire: v.commentaire, conseils: v.conseils || null })
      .subscribe({
        next: (r) => {
          this.envoiAvis.set(false);
          this.avisEnvoye.set(true);
          this.formAvis.reset({ note: 3, commentaire: '', conseils: '' });
          this.notifications.succes('Avis envoyé', r.message);
        },
        error: (err) => {
          this.envoiAvis.set(false);
          this.notifications.erreur('Envoi impossible', messageErreur(err));
        },
      });
  }
}
