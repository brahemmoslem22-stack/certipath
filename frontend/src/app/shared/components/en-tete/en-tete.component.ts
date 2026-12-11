import { ChangeDetectionStrategy, Component, ElementRef, HostListener, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../core/services/auth.service';
import { IconeComponent } from '../icone/icone.component';

@Component({
  selector: 'cp-en-tete',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, IconeComponent],
  templateUrl: './en-tete.component.html',
  styleUrl: './en-tete.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EnTeteComponent {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly element = inject(ElementRef<HTMLElement>);

  protected readonly menuOuvert = signal(false);
  protected readonly menuCompteOuvert = signal(false);

  protected readonly liens = [
    { chemin: '/certifications', libelle: 'Certifications' },
    { chemin: '/parcours/nouveau', libelle: 'Mon parcours' },
    { chemin: '/ressources', libelle: 'Ressources' },
    { chemin: '/examens', libelle: 'Examens blancs' },
    { chemin: '/a-propos', libelle: 'À propos' },
  ];

  constructor() {
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => {
        this.menuOuvert.set(false);
        this.menuCompteOuvert.set(false);
      });
  }

  /** Recherche globale : un simple champ, sans FormsModule (bundle initial plus léger). */
  protected rechercher(evenement: Event, champ: HTMLInputElement): void {
    evenement.preventDefault();
    const q = champ.value.trim();
    void this.router.navigate(['/certifications'], { queryParams: q ? { q } : {} });
    champ.value = '';
  }

  protected basculerMenu(): void {
    this.menuOuvert.update((v) => !v);
  }

  protected basculerCompte(evenement: Event): void {
    evenement.stopPropagation();
    this.menuCompteOuvert.update((v) => !v);
  }

  protected deconnexion(): void {
    this.auth.deconnexion();
  }

  /** Ferme le menu du compte lors d'un clic en dehors de celui-ci. */
  @HostListener('document:click', ['$event'])
  protected fermerMenuCompte(evenement: MouseEvent): void {
    const compte = (this.element.nativeElement as HTMLElement).querySelector('.compte');
    if (compte && evenement.target instanceof Node && compte.contains(evenement.target)) return;
    this.menuCompteOuvert.set(false);
  }

  @HostListener('document:keydown.escape')
  protected fermerTout(): void {
    this.menuCompteOuvert.set(false);
    this.menuOuvert.set(false);
  }
}
