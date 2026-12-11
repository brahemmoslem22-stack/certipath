import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  HostListener,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { toObservable, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { catchError, of, switchMap, tap } from 'rxjs';
import { ExamService } from '../../core/services/exam.service';
import { NotificationService } from '../../core/services/notification.service';
import { messageErreur } from '../../core/services/api';
import { LIBELLES_NIVEAU } from '../../core/models/certification.model';
import type { Examen, ResultatExamen } from '../../core/models/exam.model';
import { CarteQuestionComponent } from '../../shared/components/carte-question/carte-question.component';
import { JaugePreparationComponent } from '../../shared/components/jauge-preparation/jauge-preparation.component';
import { IconeComponent } from '../../shared/components/icone/icone.component';

type Phase = 'chargement' | 'intro' | 'en-cours' | 'envoi' | 'resultat' | 'erreur';

/** Seuil de réussite visé, affiché comme repère. */
const SEUIL_REUSSITE = 80;

import { EtatVideComponent } from '../../shared/components/etat-vide/etat-vide.component';

@Component({
  selector: 'cp-examen',
  standalone: true,
  imports: [EtatVideComponent, RouterLink, CarteQuestionComponent, JaugePreparationComponent, IconeComponent],
  templateUrl: './examen.component.html',
  styleUrl: './examen.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExamenComponent {
  /** :id = identifiant de la certification */
  readonly id = input.required<string>();

  private readonly service = inject(ExamService);
  private readonly notifications = inject(NotificationService);
  private readonly titre = inject(Title);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly phase = signal<Phase>('chargement');
  protected readonly examen = signal<Examen | null>(null);
  protected readonly erreur = signal<string | null>(null);
  protected readonly index = signal(0);
  protected readonly reponses = signal<Partial<Record<number, number>>>({});
  protected readonly marquees = signal<Set<number>>(new Set());
  protected readonly restant = signal(0);
  protected readonly resultat = signal<ResultatExamen | null>(null);
  protected readonly confirmerFin = signal(false);
  protected readonly filtreCorrection = signal<'toutes' | 'erreurs'>('toutes');

  protected readonly seuil = SEUIL_REUSSITE;
  protected readonly libellesNiveau = LIBELLES_NIVEAU;

  private minuteur: ReturnType<typeof setInterval> | null = null;
  private debut = 0;

  protected readonly questions = computed(() => this.examen()?.questions ?? []);
  protected readonly question = computed(() => this.questions()[this.index()] ?? null);
  protected readonly nbRepondues = computed(() => Object.keys(this.reponses()).length);
  protected readonly nbSansReponse = computed(() => this.questions().length - this.nbRepondues());
  protected readonly progression = computed(() =>
    this.questions().length ? Math.round((this.nbRepondues() / this.questions().length) * 100) : 0,
  );
  protected readonly tempsAffiche = computed(() => {
    const s = Math.max(0, this.restant());
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  });
  protected readonly tempsCritique = computed(() => this.restant() <= 60);

  protected readonly correctionsAffichees = computed(() => {
    const r = this.resultat();
    if (!r) return [];
    return this.filtreCorrection() === 'erreurs' ? r.corrections.filter((c) => !c.estCorrecte) : r.corrections;
  });

  constructor() {
    toObservable(this.id)
      .pipe(
        tap(() => this.reinitialiser()),
        switchMap((id) =>
          this.service.demarrer(Number(id)).pipe(
            catchError((err) => {
              this.erreur.set(messageErreur(err, 'Examen indisponible.'));
              this.phase.set('erreur');
              return of(null);
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((e) => {
        if (!e) return;
        this.examen.set(e);
        this.restant.set(e.dureeLimiteSecondes);
        this.phase.set('intro');
        this.titre.setTitle(`Examen blanc ${e.certification.code} — CertiPath`);
      });

    this.destroyRef.onDestroy(() => this.arreterMinuteur());
  }

  protected commencer(): void {
    this.phase.set('en-cours');
    this.debut = Date.now();
    this.minuteur = setInterval(() => {
      this.restant.update((s) => s - 1);
      if (this.restant() <= 0) {
        this.notifications.afficher('info', 'Temps écoulé', 'Vos réponses ont été envoyées automatiquement.');
        this.terminer();
      }
    }, 1000);
  }

  protected choisir(optionId: number): void {
    const q = this.question();
    if (!q) return;
    this.reponses.update((r) => ({ ...r, [q.id]: optionId }));
  }

  protected basculerMarque(): void {
    const q = this.question();
    if (!q) return;
    this.marquees.update((s) => {
      const copie = new Set(s);
      if (copie.has(q.id)) copie.delete(q.id);
      else copie.add(q.id);
      return copie;
    });
  }

  protected aller(i: number): void {
    if (i >= 0 && i < this.questions().length) this.index.set(i);
    this.confirmerFin.set(false);
  }

  protected demanderFin(): void {
    if (this.nbSansReponse() > 0) this.confirmerFin.set(true);
    else this.terminer();
  }

  protected terminer(): void {
    const e = this.examen();
    if (!e || this.phase() !== 'en-cours') return;
    this.arreterMinuteur();
    this.phase.set('envoi');
    const r = this.reponses();
    this.service
      .soumettre(e.certification.id, {
        questionIds: e.questions.map((q) => q.id),
        reponses: e.questions.map((q) => ({ questionId: q.id, optionId: r[q.id] ?? null })),
        dureeSecondes: Math.min(e.dureeLimiteSecondes, Math.round((Date.now() - this.debut) / 1000)),
      })
      .subscribe({
        next: (res) => {
          this.resultat.set(res);
          this.phase.set('resultat');
          this.notifications.badges(res.nouveauxBadges);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        },
        error: (err) => {
          this.erreur.set(messageErreur(err, 'L’envoi de vos réponses a échoué.'));
          this.phase.set('erreur');
        },
      });
  }

  protected recommencer(): void {
    const id = this.id();
    this.reinitialiser();
    this.service.demarrer(Number(id)).subscribe({
      next: (e) => {
        this.examen.set(e);
        this.restant.set(e.dureeLimiteSecondes);
        this.phase.set('intro');
      },
      error: (err) => {
        this.erreur.set(messageErreur(err));
        this.phase.set('erreur');
      },
    });
  }

  protected etatPastille(i: number): string {
    const q = this.questions()[i];
    if (!q) return '';
    const classes = [];
    if (this.reponses()[q.id] !== undefined) classes.push('repondue');
    if (this.marquees().has(q.id)) classes.push('marquee');
    if (i === this.index()) classes.push('courante');
    return classes.join(' ');
  }

  protected minutes(s: number): string {
    return `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')} s`;
  }

  @HostListener('window:beforeunload', ['$event'])
  protected avertirAvantDepart(evenement: BeforeUnloadEvent): void {
    if (this.phase() === 'en-cours') evenement.preventDefault();
  }

  private reinitialiser(): void {
    this.arreterMinuteur();
    this.phase.set('chargement');
    this.examen.set(null);
    this.erreur.set(null);
    this.index.set(0);
    this.reponses.set({});
    this.marquees.set(new Set());
    this.resultat.set(null);
    this.confirmerFin.set(false);
    this.filtreCorrection.set('toutes');
  }

  private arreterMinuteur(): void {
    if (this.minuteur) clearInterval(this.minuteur);
    this.minuteur = null;
  }
}
