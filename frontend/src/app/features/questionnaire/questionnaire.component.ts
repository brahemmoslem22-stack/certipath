import { ChangeDetectionStrategy, Component, computed, inject, input, type OnInit, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { Router } from '@angular/router';
import { ParcoursService } from '../../core/services/parcours.service';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { messageErreur } from '../../core/services/api';
import {
  DESCRIPTIONS_DOMAINE,
  LIBELLES_DOMAINE,
  type Domaine,
  type Niveau,
} from '../../core/models/certification.model';
import type { ApercuParcours, EtapeAffichee, ReponsesQuestionnaire } from '../../core/models/parcours.model';
import { FeuilleDeRouteComponent } from '../../shared/components/feuille-de-route/feuille-de-route.component';
import { IconeComponent } from '../../shared/components/icone/icone.component';

interface Choix<T> {
  valeur: T;
  titre: string;
  detail: string;
  icone?: string;
}

const ETAPES = ['Niveau', 'Domaine', 'Budget', 'Temps'] as const;

@Component({
  selector: 'cp-questionnaire',
  standalone: true,
  imports: [DecimalPipe, FeuilleDeRouteComponent, IconeComponent],
  templateUrl: './questionnaire.component.html',
  styleUrl: './questionnaire.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuestionnaireComponent implements OnInit {
  /** Paramètres d'URL facultatifs : ?domaine=CLOUD, ?reprise=1 après connexion. */
  readonly domaine = input<string | undefined>();
  readonly reprise = input<string | undefined>();

  private readonly service = inject(ParcoursService);
  private readonly router = inject(Router);
  private readonly notifications = inject(NotificationService);
  protected readonly auth = inject(AuthService);

  protected readonly etapes = ETAPES;
  protected readonly libellesDomaine = LIBELLES_DOMAINE;
  protected readonly etape = signal(0);
  protected readonly reponses = signal<Partial<ReponsesQuestionnaire>>({});
  protected readonly envoi = signal(false);
  protected readonly erreur = signal<string | null>(null);
  protected readonly apercu = signal<ApercuParcours | null>(null);
  protected budgetPersonnalise = '';

  protected readonly niveaux: Choix<Niveau>[] = [
    {
      valeur: 'DEBUTANT',
      titre: 'Débutant',
      detail: 'Je découvre le domaine, aucune certification pour l’instant.',
      icone: 'drapeau',
    },
    {
      valeur: 'INTERMEDIAIRE',
      titre: 'Intermédiaire',
      detail: 'J’ai les bases ou une première certification.',
      icone: 'progression',
    },
    {
      valeur: 'AVANCE',
      titre: 'Avancé',
      detail: 'J’ai déjà plusieurs certifications ou de l’expérience.',
      icone: 'trophy',
    },
  ];

  protected readonly domaines: Choix<Domaine>[] = (Object.keys(LIBELLES_DOMAINE) as Domaine[]).map((d) => ({
    valeur: d,
    titre: LIBELLES_DOMAINE[d],
    detail: DESCRIPTIONS_DOMAINE[d],
  }));

  protected readonly budgets: Choix<number>[] = [
    { valeur: 500, titre: '500 TND', detail: 'Petit budget, priorité aux examens abordables' },
    { valeur: 1000, titre: '1 000 TND', detail: 'Deux à trois certifications d’entrée' },
    { valeur: 2000, titre: '2 000 TND', detail: 'Un parcours complet jusqu’au niveau intermédiaire' },
    { valeur: 5000, titre: '5 000 TND ou plus', detail: 'Pas de contrainte forte' },
  ];

  protected readonly temps: Choix<number>[] = [
    { valeur: 3, titre: '3 h / semaine', detail: 'Pendant les périodes d’examens' },
    { valeur: 6, titre: '6 h / semaine', detail: 'Rythme régulier recommandé' },
    { valeur: 10, titre: '10 h / semaine', detail: 'Préparation soutenue' },
    { valeur: 15, titre: '15 h / semaine', detail: 'Vacances ou stage' },
  ];

  protected readonly peutContinuer = computed(() => {
    const r = this.reponses();
    return [r.niveau, r.domaine, r.budgetMaxTND, r.heuresSemaine][this.etape()] !== undefined;
  });

  protected readonly etapesApercu = computed<EtapeAffichee[]>(() =>
    (this.apercu()?.etapes ?? []).map((e) => ({
      id: null,
      ordre: e.ordre,
      certificationId: e.certificationId,
      nom: e.nom,
      code: e.code,
      niveau: e.niveau,
      coutTND: e.coutTND,
      dureeMois: e.dureeMoisAjustee,
      statut: e.statut,
      scorePreparation: null,
      nbQuestions: null,
    })),
  );

  ngOnInit(): void {
    const d = this.domaine();
    if (d && d in LIBELLES_DOMAINE) this.reponses.update((r) => ({ ...r, domaine: d as Domaine }));

    // Retour après connexion : on enregistre directement le parcours mémorisé
    const memorisees = this.service.reponsesMemorisees();
    if (this.reprise() && memorisees && this.auth.estConnecte()) {
      this.reponses.set(memorisees);
      this.etape.set(3);
      this.generer();
    }
  }

  protected choisir<K extends keyof ReponsesQuestionnaire>(cle: K, valeur: ReponsesQuestionnaire[K]): void {
    this.reponses.update((r) => ({ ...r, [cle]: valeur }));
    if (cle === 'budgetMaxTND') this.budgetPersonnalise = '';
  }

  protected saisirBudget(evenement: Event): void {
    const brut = (evenement.target as HTMLInputElement).value;
    this.budgetPersonnalise = brut;
    const valeur = Math.round(Number(brut));
    this.reponses.update((r) => ({ ...r, budgetMaxTND: brut !== '' && valeur >= 0 ? valeur : undefined }));
  }

  protected suivant(): void {
    if (!this.peutContinuer()) return;
    if (this.etape() < ETAPES.length - 1) this.etape.update((e) => e + 1);
    else this.generer();
  }

  protected precedent(): void {
    if (this.apercu()) {
      this.apercu.set(null);
      return;
    }
    this.etape.update((e) => Math.max(0, e - 1));
  }

  protected recommencer(): void {
    this.apercu.set(null);
    this.erreur.set(null);
    this.etape.set(0);
  }

  protected enregistrerApresConnexion(destination: 'connexion' | 'inscription'): void {
    const r = this.reponses() as ReponsesQuestionnaire;
    this.service.memoriserReponses(r);
    void this.router.navigate([`/${destination}`], { queryParams: { retour: '/parcours/nouveau?reprise=1' } });
  }

  private generer(): void {
    const r = this.reponses();
    if (!r.niveau || !r.domaine || r.budgetMaxTND === undefined || !r.heuresSemaine) return;
    this.envoi.set(true);
    this.erreur.set(null);

    this.service.generer(r as ReponsesQuestionnaire).subscribe({
      next: (resultat) => {
        this.envoi.set(false);
        if (resultat.enregistre) {
          this.service.oublierReponses();
          this.notifications.succes(
            'Parcours enregistré',
            `${resultat.parcours.etapes.length} certifications dans l’ordre recommandé.`,
          );
          this.notifications.badges(resultat.nouveauxBadges);
          void this.router.navigate(['/parcours', resultat.parcours.id]);
        } else {
          this.apercu.set(resultat.apercu);
        }
      },
      error: (err) => {
        this.envoi.set(false);
        this.erreur.set(messageErreur(err));
      },
    });
  }

  protected formatMois(m: number): string {
    return String(Math.round(m * 10) / 10).replace('.', ',');
  }
}
