import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import {
  LIBELLES_DOMAINE,
  LIBELLES_NIVEAU,
  type Domaine,
  type FiltresCatalogue,
  type Niveau,
  type OptionsFiltres,
} from '../../../core/models/certification.model';
import { IconeComponent } from '../icone/icone.component';

@Component({
  selector: 'cp-panneau-filtres',
  standalone: true,
  imports: [DecimalPipe, IconeComponent],
  templateUrl: './panneau-filtres.component.html',
  styleUrl: './panneau-filtres.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PanneauFiltresComponent {
  readonly options = input<OptionsFiltres | null>(null);
  readonly filtres = input.required<FiltresCatalogue>();
  readonly changement = output<Partial<FiltresCatalogue>>();
  readonly reinitialisation = output<void>();

  protected readonly ouvertMobile = signal(false);
  protected readonly libellesDomaine = LIBELLES_DOMAINE;
  protected readonly libellesNiveau = LIBELLES_NIVEAU;

  protected readonly budgetMax = computed(() => {
    const max = this.options()?.coutMax ?? 4000;
    return Math.ceil(max / 100) * 100;
  });
  protected readonly budgetCourant = computed(() => this.filtres().budgetMax ?? this.budgetMax());
  protected readonly nbActifs = computed(() => {
    const f = this.filtres();
    return (
      (f.domaine?.length ?? 0) + (f.niveau?.length ?? 0) + (f.editeurId?.length ?? 0) + (f.budgetMax != null ? 1 : 0)
    );
  });

  protected estCoche<T>(liste: T[] | undefined, valeur: T): boolean {
    return (liste ?? []).includes(valeur);
  }

  private basculer<T>(liste: T[] | undefined, valeur: T): T[] {
    const actuelle = liste ?? [];
    return actuelle.includes(valeur) ? actuelle.filter((v) => v !== valeur) : [...actuelle, valeur];
  }

  protected basculerDomaine(d: Domaine): void {
    this.changement.emit({ domaine: this.basculer(this.filtres().domaine, d) });
  }

  protected basculerNiveau(n: Niveau): void {
    this.changement.emit({ niveau: this.basculer(this.filtres().niveau, n) });
  }

  protected basculerEditeur(id: number): void {
    this.changement.emit({ editeurId: this.basculer(this.filtres().editeurId, id) });
  }

  protected changerBudget(evenement: Event): void {
    const valeur = Number((evenement.target as HTMLInputElement).value);
    this.changement.emit({ budgetMax: valeur >= this.budgetMax() ? null : valeur });
  }
}
