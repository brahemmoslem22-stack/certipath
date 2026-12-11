import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, type ParamMap, Router } from '@angular/router';
import { Subject, catchError, debounceTime, distinctUntilChanged, map, of, switchMap, tap } from 'rxjs';
import { CertificationService } from '../../core/services/certification.service';
import { messageErreur } from '../../core/services/api';
import {
  LIBELLES_DOMAINE,
  LIBELLES_TRI,
  type Certification,
  type Domaine,
  type FiltresCatalogue,
  type Niveau,
  type OptionsFiltres,
  type PageResultat,
  type TriCatalogue,
} from '../../core/models/certification.model';
import { CarteCertificationComponent } from '../../shared/components/carte-certification/carte-certification.component';
import { PanneauFiltresComponent } from '../../shared/components/panneau-filtres/panneau-filtres.component';
import { IconeComponent } from '../../shared/components/icone/icone.component';

const DOMAINES = Object.keys(LIBELLES_DOMAINE) as Domaine[];
const NIVEAUX: Niveau[] = ['DEBUTANT', 'INTERMEDIAIRE', 'AVANCE'];
const TRIS = Object.keys(LIBELLES_TRI) as TriCatalogue[];
const PAR_PAGE = 12;

/** Lit les filtres depuis l'URL : le catalogue est partageable et le bouton « retour » fonctionne. */
function lireFiltres(p: ParamMap): FiltresCatalogue {
  const liste = (cle: string) => (p.get(cle) ?? '').split(',').filter(Boolean);
  const budget = Number(p.get('budgetMax'));
  const page = Number(p.get('page'));
  const tri = p.get('tri') as TriCatalogue | null;
  return {
    q: p.get('q') ?? '',
    domaine: liste('domaine').filter((d): d is Domaine => DOMAINES.includes(d as Domaine)),
    niveau: liste('niveau').filter((n): n is Niveau => NIVEAUX.includes(n as Niveau)),
    editeurId: liste('editeurId')
      .map(Number)
      .filter((n) => Number.isInteger(n) && n > 0),
    budgetMax: p.has('budgetMax') && Number.isFinite(budget) ? budget : null,
    tri: tri && TRIS.includes(tri) ? tri : 'pertinence',
    page: Number.isInteger(page) && page > 0 ? page : 1,
    limite: PAR_PAGE,
  };
}

import { SqueletteComponent } from '../../shared/components/squelette/squelette.component';

import { EtatVideComponent } from '../../shared/components/etat-vide/etat-vide.component';

@Component({
  selector: 'cp-catalogue',
  standalone: true,
  imports: [
    EtatVideComponent,
    SqueletteComponent,
    FormsModule,
    CarteCertificationComponent,
    PanneauFiltresComponent,
    IconeComponent,
  ],
  templateUrl: './catalogue.component.html',
  styleUrl: './catalogue.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CatalogueComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly service = inject(CertificationService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly filtres = signal<FiltresCatalogue>(lireFiltres(this.route.snapshot.queryParamMap));
  protected readonly resultat = signal<PageResultat<Certification> | null>(null);
  protected readonly options = signal<OptionsFiltres | null>(null);
  protected readonly chargement = signal(true);
  protected readonly erreur = signal<string | null>(null);

  protected readonly libellesTri = LIBELLES_TRI;
  protected readonly tris = TRIS;
  protected recherche = this.filtres().q ?? '';
  private readonly saisie$ = new Subject<string>();

  constructor() {
    this.service
      .optionsFiltres()
      .pipe(takeUntilDestroyed())
      .subscribe({ next: (o) => this.options.set(o), error: () => this.options.set(null) });

    this.route.queryParamMap
      .pipe(
        map(lireFiltres),
        tap((f) => {
          this.filtres.set(f);
          this.recherche = f.q ?? '';
          this.chargement.set(true);
          this.erreur.set(null);
        }),
        switchMap((f) =>
          this.service.lister(f).pipe(
            catchError((err) => {
              this.erreur.set(messageErreur(err));
              return of(null);
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((r) => {
        this.resultat.set(r);
        this.chargement.set(false);
      });

    this.saisie$
      .pipe(debounceTime(350), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe((q) => this.appliquer({ q: q.trim() }));
  }

  protected saisirRecherche(valeur: string): void {
    this.saisie$.next(valeur);
  }

  /** Met à jour l'URL ; tout changement de filtre revient à la page 1. */
  protected appliquer(changement: Partial<FiltresCatalogue>, garderPage = false): void {
    const f = { ...this.filtres(), ...changement };
    if (!garderPage) f.page = 1;
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        q: f.q || null,
        domaine: f.domaine?.length ? f.domaine.join(',') : null,
        niveau: f.niveau?.length ? f.niveau.join(',') : null,
        editeurId: f.editeurId?.length ? f.editeurId.join(',') : null,
        budgetMax: f.budgetMax ?? null,
        tri: f.tri && f.tri !== 'pertinence' ? f.tri : null,
        page: f.page && f.page > 1 ? f.page : null,
      },
    });
  }

  protected changerTri(evenement: Event): void {
    this.appliquer({ tri: (evenement.target as HTMLSelectElement).value as TriCatalogue });
  }

  protected allerPage(page: number): void {
    this.appliquer({ page }, true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected reinitialiser(): void {
    this.recherche = '';
    void this.router.navigate([], { relativeTo: this.route, queryParams: {} });
  }

  protected pages(total: number): number[] {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
}
