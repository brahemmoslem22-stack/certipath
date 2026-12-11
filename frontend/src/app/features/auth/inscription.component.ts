import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { messageErreur } from '../../core/services/api';
import { IconeComponent } from '../../shared/components/icone/icone.component';
import { retourSur } from './connexion.component';

@Component({
  selector: 'cp-inscription',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, IconeComponent],
  templateUrl: './inscription.component.html',
  styleUrl: './auth.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InscriptionComponent {
  readonly retour = input<string | undefined>();

  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  protected readonly envoi = signal(false);
  protected readonly erreur = signal<string | null>(null);
  protected readonly voirMdp = signal(false);

  protected readonly form = this.fb.nonNullable.group({
    nom: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email]],
    motDePasse: ['', [Validators.required, Validators.minLength(8), Validators.pattern(/^(?=.*[A-Za-z])(?=.*\d).+$/)]],
    role: ['ETUDIANT' as 'ETUDIANT' | 'PROFESSIONNEL', Validators.required],
    ecole: ['', [Validators.maxLength(120)]],
  });

  protected envoyer(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.envoi.set(true);
    this.erreur.set(null);
    const v = this.form.getRawValue();
    this.auth.inscription({ ...v, ecole: v.ecole || null }).subscribe({
      next: () => void this.router.navigateByUrl(retourSur(this.retour(), '/parcours/nouveau')),
      error: (err) => {
        this.envoi.set(false);
        this.erreur.set(messageErreur(err));
      },
    });
  }
}
