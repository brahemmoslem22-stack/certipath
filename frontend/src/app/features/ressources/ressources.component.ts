import { ChangeDetectionStrategy, Component, computed, inject, input, type OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CertificationService } from '../../core/services/certification.service';
import { messageErreur } from '../../core/services/api';
import { LIBELLES_TYPE_RESSOURCE, type Ressource, type TypeRessource } from '../../core/models/certification.model';
import { IconeComponent } from '../../shared/components/icone/icone.component';

type Filtre = TypeRessource | 'TOUS';

import { SqueletteComponent } from '../../shared/components/squelette/squelette.component';

import { EtatVideComponent } from '../../shared/components/etat-vide/etat-vide.component';

@Component({
  selector: 'cp-ressources',
  standalone: true,
  imports: [EtatVideComponent, SqueletteComponent, RouterLink, FormsModule, IconeComponent],
  templateUrl: './ressources.component.html',
  styleUrl: './ressources.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RessourcesComponent implements OnInit {
  /** ?type=COURS_GRATUIT | PROGRAMME_ETUDIANT | CENTRE_EXAMEN */
  readonly type = input<string | undefined>();

  private readonly service = inject(CertificationService);
  private readonly router = inject(Router);

  protected readonly toutes = signal<Ressource[] | null>(null);
  protected readonly erreur = signal<string | null>(null);
  protected readonly filtre = signal<Filtre>('TOUS');
  protected readonly recherche = signal('');

  protected readonly libelles = LIBELLES_TYPE_RESSOURCE;
  protected readonly onglets: { cle: Filtre; libelle: string; icone: string; description: string }[] = [
    { cle: 'TOUS', libelle: 'Toutes', icone: 'livre', description: '' },
    {
      cle: 'COURS_GRATUIT',
      libelle: 'Cours gratuits',
      icone: 'livre',
      description: 'Cours officiels et contenus gratuits pour réviser.',
    },
    {
      cle: 'PROGRAMME_ETUDIANT',
      libelle: 'Programmes étudiants',
      icone: 'diplome',
      description: 'Crédits cloud, bons d’examen et académies dans les universités.',
    },
    {
      cle: 'CENTRE_EXAMEN',
      libelle: 'Centres d’examen',
      icone: 'epingle',
      description: 'Où passer l’examen en Tunisie, en centre ou en ligne.',
    },
  ];

  protected readonly visibles = computed(() => {
    const liste = this.toutes() ?? [];
    const f = this.filtre();
    const q = this.recherche().trim().toLowerCase();
    return liste.filter(
      (r) =>
        (f === 'TOUS' || r.type === f) &&
        (!q ||
          r.titre.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q) ||
          (r.certification?.nom.toLowerCase().includes(q) ?? false) ||
          (r.localisationTunisie?.toLowerCase().includes(q) ?? false)),
    );
  });

  protected readonly description = computed(() => this.onglets.find((o) => o.cle === this.filtre())?.description ?? '');

  ngOnInit(): void {
    const t = this.type();
    if (t && t in LIBELLES_TYPE_RESSOURCE) this.filtre.set(t as TypeRessource);

    this.service.ressources().subscribe({
      next: (r) => this.toutes.set(r),
      error: (err) => {
        this.erreur.set(messageErreur(err));
        this.toutes.set([]);
      },
    });
  }

  protected choisir(f: Filtre): void {
    this.filtre.set(f);
    void this.router.navigate([], { queryParams: { type: f === 'TOUS' ? null : f }, replaceUrl: true });
  }

  protected compte(f: Filtre): number {
    const liste = this.toutes() ?? [];
    return f === 'TOUS' ? liste.length : liste.filter((r) => r.type === f).length;
  }

  protected iconeType(t: TypeRessource): string {
    return { COURS_GRATUIT: 'livre', PROGRAMME_ETUDIANT: 'diplome', CENTRE_EXAMEN: 'epingle' }[t];
  }
}
