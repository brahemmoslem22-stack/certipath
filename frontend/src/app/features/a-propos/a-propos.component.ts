import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ContactService, LIBELLES_SUJET, type SujetContact } from '../../core/services/contact.service';
import { NotificationService } from '../../core/services/notification.service';
import { messageErreur } from '../../core/services/api';
import { IconeComponent } from '../../shared/components/icone/icone.component';

const LONGUEUR_MAX = 3000;

@Component({
  selector: 'cp-a-propos',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, IconeComponent],
  templateUrl: './a-propos.component.html',
  styleUrl: './a-propos.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AProposComponent {
  private readonly fb = inject(FormBuilder);
  private readonly contact = inject(ContactService);
  private readonly notifications = inject(NotificationService);
  private readonly auth = inject(AuthService);

  protected readonly envoi = signal(false);
  protected readonly envoye = signal<string | null>(null);
  protected readonly erreur = signal<string | null>(null);
  protected readonly longueurMax = LONGUEUR_MAX;
  protected readonly libellesSujet = LIBELLES_SUJET;
  protected readonly sujets = Object.keys(LIBELLES_SUJET) as SujetContact[];

  protected readonly form = this.fb.nonNullable.group({
    nom: [
      this.auth.utilisateur()?.nom ?? '',
      [Validators.required, Validators.minLength(2), Validators.maxLength(120)],
    ],
    email: [this.auth.utilisateur()?.email ?? '', [Validators.required, Validators.email]],
    sujet: ['' as SujetContact | '', Validators.required],
    message: ['', [Validators.required, Validators.minLength(20), Validators.maxLength(LONGUEUR_MAX)]],
    siteWeb: [''],
  });

  private readonly texte = toSignal(this.form.controls.message.valueChanges, { initialValue: '' });
  protected readonly nbCaracteres = computed(() => this.texte().length);

  protected readonly valeurs = [
    {
      icone: 'map',
      titre: 'Clarté',
      texte: 'Un seul endroit pour comprendre quelle certification passer et dans quel ordre.',
    },
    { icone: 'cadeau', titre: 'Accessibilité', texte: 'Des coûts en dinars et une priorité aux ressources gratuites.' },
    {
      icone: 'target',
      titre: 'Progression',
      texte: 'S’entraîner, mesurer ses progrès et rester motivé jusqu’à l’examen.',
    },
  ];

  protected readonly faq = [
    {
      q: 'CertiPath est-il gratuit ?',
      r: 'Oui. Le catalogue, le générateur de parcours, les examens blancs et le tableau de bord sont gratuits. Seuls les examens officiels sont payants, auprès de chaque éditeur.',
    },
    {
      q: 'Comment le parcours est-il calculé ?',
      r: 'À partir de vos réponses (niveau, domaine, budget, temps disponible), CertiPath retient les certifications adaptées, ajoute leurs prérequis puis les ordonne pour que chaque prérequis passe avant la certification qui en dépend. Les certifications qui dépassent votre budget sont signalées.',
    },
    {
      q: 'Les prix affichés sont-ils exacts ?',
      r: 'Ce sont des estimations : prix publics des examens convertis en dinars. Ils peuvent varier selon le taux de change et les promotions. Vérifiez toujours le prix sur le site officiel avant de réserver.',
    },
    {
      q: 'Les examens blancs sont-ils les vrais examens ?',
      r: 'Non. Ce sont des questions d’entraînement rédigées pour couvrir les thèmes du programme officiel. Elles servent à mesurer votre préparation, pas à reproduire l’examen.',
    },
    {
      q: 'Comment est calculé le score de préparation ?',
      r: 'C’est une moyenne de vos 5 derniers examens blancs, où les plus récents comptent davantage. Tant que vous avez fait moins de 3 tentatives, le score est légèrement réduit : un seul bon résultat ne suffit pas pour être prêt.',
    },
    {
      q: 'Où passer l’examen en Tunisie ?',
      r: 'La plupart des éditeurs passent par des centres agréés Pearson VUE ou par un examen en ligne surveillé depuis chez vous. La page Ressources, rubrique « Centres d’examen », regroupe les liens utiles.',
    },
  ];

  protected champInvalide(nom: 'nom' | 'email' | 'sujet' | 'message'): boolean {
    const c = this.form.controls[nom];
    return c.touched && c.invalid;
  }

  protected envoyer(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.envoi.set(true);
    this.erreur.set(null);
    const v = this.form.getRawValue();
    this.contact.envoyer({ ...v, sujet: v.sujet as SujetContact }).subscribe({
      next: (r) => {
        this.envoi.set(false);
        this.envoye.set(r.message);
        this.notifications.succes('Message envoyé', 'Merci de nous avoir écrit.');
        this.form.reset({ nom: v.nom, email: v.email, sujet: '', message: '', siteWeb: '' });
      },
      error: (err) => {
        this.envoi.set(false);
        this.erreur.set(messageErreur(err));
      },
    });
  }

  protected nouveauMessage(): void {
    this.envoye.set(null);
  }
}
