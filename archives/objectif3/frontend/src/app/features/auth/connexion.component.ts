import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { messageErreur } from '../../core/services/api';
import { IconeComponent } from '../../shared/components/icone/icone.component';

/** N'accepte qu'un chemin interne comme destination de retour (évite les redirections ouvertes). */
export function retourSur(retour: string | undefined, parDefaut = '/tableau-de-bord'): string {
  return retour && retour.startsWith('/') && !retour.startsWith('//') ? retour : parDefaut;
}

@Component({
  selector: 'cp-connexion',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, IconeComponent],
  templateUrl: './connexion.component.html',
  styleUrl: './auth.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConnexionComponent {
  readonly retour = input<string | undefined>();
  readonly expiree = input<string | undefined>();

  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  protected readonly envoi = signal(false);
  protected readonly erreur = signal<string | null>(null);
  protected readonly voirMdp = signal(false);

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    motDePasse: ['', [Validators.required]],
  });

  protected envoyer(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.envoi.set(true);
    this.erreur.set(null);
    this.auth.connexion(this.form.getRawValue()).subscribe({
      next: () => void this.router.navigateByUrl(retourSur(this.retour())),
      error: (err) => {
        this.envoi.set(false);
        this.erreur.set(messageErreur(err));
      },
    });
  }
}
