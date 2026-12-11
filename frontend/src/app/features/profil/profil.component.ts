import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import {
  type AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  type ValidationErrors,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { UserService } from '../../core/services/user.service';
import { ExamService } from '../../core/services/exam.service';
import { ParcoursService } from '../../core/services/parcours.service';
import { NotificationService } from '../../core/services/notification.service';
import { messageErreur } from '../../core/services/api';
import { LIBELLES_ROLE } from '../../core/models/user.model';
import { LIBELLES_DOMAINE } from '../../core/models/certification.model';
import type { BadgeUtilisateur } from '../../core/models/exam.model';
import type { ResumeParcours } from '../../core/models/parcours.model';
import { CarteBadgeComponent } from '../../shared/components/carte-badge/carte-badge.component';
import { EtatVideComponent } from '../../shared/components/etat-vide/etat-vide.component';
import { SqueletteComponent } from '../../shared/components/squelette/squelette.component';
import { IconeComponent } from '../../shared/components/icone/icone.component';

/** Validateur de groupe : le nouveau mot de passe et sa confirmation doivent être identiques. */
function motsDePasseIdentiques(groupe: AbstractControl): ValidationErrors | null {
  const nouveau = groupe.get('nouveau')?.value;
  const confirmation = groupe.get('confirmation')?.value;
  return nouveau && confirmation && nouveau !== confirmation ? { differents: true } : null;
}

type Section = 'informations' | 'securite' | 'badges' | 'parcours';

@Component({
  selector: 'cp-profil',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    DatePipe,
    CarteBadgeComponent,
    EtatVideComponent,
    SqueletteComponent,
    IconeComponent,
  ],
  templateUrl: './profil.component.html',
  styleUrl: './profil.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfilComponent {
  protected readonly auth = inject(AuthService);
  private readonly userService = inject(UserService);
  private readonly examService = inject(ExamService);
  private readonly parcoursService = inject(ParcoursService);
  private readonly notifications = inject(NotificationService);
  private readonly fb = inject(FormBuilder);

  protected readonly section = signal<Section>('informations');
  protected readonly badges = signal<BadgeUtilisateur[] | null>(null);
  protected readonly parcours = signal<ResumeParcours[] | null>(null);
  protected readonly envoiProfil = signal(false);
  protected readonly envoiMdp = signal(false);
  protected readonly erreurMdp = signal<string | null>(null);
  protected readonly confirmationSuppression = signal(false);
  protected readonly envoiSuppression = signal(false);
  protected readonly erreurSuppression = signal<string | null>(null);

  protected readonly libellesRole = LIBELLES_ROLE;
  protected readonly libellesDomaine = LIBELLES_DOMAINE;
  protected readonly sections: { cle: Section; libelle: string; icone: string }[] = [
    { cle: 'informations', libelle: 'Mes informations', icone: 'utilisateur' },
    { cle: 'securite', libelle: 'Sécurité', icone: 'cadenas' },
    { cle: 'badges', libelle: 'Mes badges', icone: 'award' },
    { cle: 'parcours', libelle: 'Mes parcours', icone: 'map' },
  ];

  protected readonly formProfil = this.fb.nonNullable.group({
    nom: [
      this.auth.utilisateur()?.nom ?? '',
      [Validators.required, Validators.minLength(2), Validators.maxLength(120)],
    ],
    ecole: [this.auth.utilisateur()?.ecole ?? '', [Validators.maxLength(120)]],
  });

  protected readonly formMdp = this.fb.nonNullable.group(
    {
      actuel: ['', Validators.required],
      nouveau: ['', [Validators.required, Validators.minLength(8), Validators.pattern(/^(?=.*[A-Za-z])(?=.*\d).+$/)]],
      confirmation: ['', Validators.required],
    },
    { validators: motsDePasseIdentiques },
  );

  protected readonly formSuppression = this.fb.nonNullable.group({ motDePasse: ['', Validators.required] });

  constructor() {
    forkJoin({ badges: this.examService.badges(), parcours: this.parcoursService.mesParcours() }).subscribe({
      next: ({ badges, parcours }) => {
        this.badges.set(badges);
        this.parcours.set(parcours);
      },
      error: () => {
        this.badges.set([]);
        this.parcours.set([]);
      },
    });
  }

  protected nbBadgesObtenus(): number {
    return this.badges()?.filter((b) => b.obtenu).length ?? 0;
  }

  protected enregistrerProfil(): void {
    if (this.formProfil.invalid) {
      this.formProfil.markAllAsTouched();
      return;
    }
    this.envoiProfil.set(true);
    const v = this.formProfil.getRawValue();
    this.userService.modifierProfil({ nom: v.nom, ecole: v.ecole || null }).subscribe({
      next: () => {
        this.envoiProfil.set(false);
        this.formProfil.markAsPristine();
        this.notifications.succes('Profil mis à jour');
      },
      error: (err) => {
        this.envoiProfil.set(false);
        this.notifications.erreur('Enregistrement impossible', messageErreur(err));
      },
    });
  }

  protected changerMotDePasse(): void {
    if (this.formMdp.invalid) {
      this.formMdp.markAllAsTouched();
      return;
    }
    this.envoiMdp.set(true);
    this.erreurMdp.set(null);
    const { actuel, nouveau } = this.formMdp.getRawValue();
    this.userService.changerMotDePasse(actuel, nouveau).subscribe({
      next: () => {
        this.envoiMdp.set(false);
        this.formMdp.reset();
        this.notifications.succes('Mot de passe modifié', 'Utilisez-le lors de votre prochaine connexion.');
      },
      error: (err) => {
        this.envoiMdp.set(false);
        this.erreurMdp.set(messageErreur(err));
      },
    });
  }

  protected supprimerCompte(): void {
    if (this.formSuppression.invalid) {
      this.formSuppression.markAllAsTouched();
      return;
    }
    this.envoiSuppression.set(true);
    this.erreurSuppression.set(null);
    this.userService.supprimerCompte(this.formSuppression.getRawValue().motDePasse).subscribe({
      next: () => this.notifications.succes('Compte supprimé', 'Toutes vos données ont été effacées.'),
      error: (err) => {
        this.envoiSuppression.set(false);
        this.erreurSuppression.set(messageErreur(err));
      },
    });
  }
}
