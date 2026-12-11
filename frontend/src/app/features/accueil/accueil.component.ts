import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CertificationService } from '../../core/services/certification.service';
import { AuthService } from '../../core/services/auth.service';
import {
  DESCRIPTIONS_DOMAINE,
  LIBELLES_DOMAINE,
  type Certification,
  type Domaine,
} from '../../core/models/certification.model';
import { CarteCertificationComponent } from '../../shared/components/carte-certification/carte-certification.component';
import { IconeComponent } from '../../shared/components/icone/icone.component';

import { SqueletteComponent } from '../../shared/components/squelette/squelette.component';

@Component({
  selector: 'cp-accueil',
  standalone: true,
  imports: [SqueletteComponent, RouterLink, CarteCertificationComponent, IconeComponent],
  templateUrl: './accueil.component.html',
  styleUrl: './accueil.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccueilComponent {
  private readonly certifications = inject(CertificationService);
  protected readonly auth = inject(AuthService);

  protected readonly populaires = signal<Certification[] | null>(null);
  protected readonly total = signal<number | null>(null);
  protected readonly erreur = signal(false);

  protected readonly domaines = Object.keys(LIBELLES_DOMAINE) as Domaine[];
  protected readonly libellesDomaine = LIBELLES_DOMAINE;
  protected readonly descriptionsDomaine = DESCRIPTIONS_DOMAINE;

  protected readonly iconesDomaine: Record<Domaine, string> = {
    CLOUD: 'cloud',
    RESEAUX: 'progression',
    CYBERSECURITE: 'cadenas',
    DEVOPS: 'reglages',
    DATA: 'tableau',
    TELECOM: 'drapeau',
  };

  protected readonly piliers = [
    {
      icone: 'map',
      titre: 'Personnalisé',
      texte:
        'Quatre questions suffisent pour générer un parcours ordonné selon les prérequis, votre budget et votre temps disponible.',
    },
    {
      icone: 'cadeau',
      titre: 'Accessible',
      texte: 'Coûts estimés en dinars, ressources gratuites, programmes étudiants et centres d’examen en Tunisie.',
    },
    {
      icone: 'target',
      titre: 'Motivant',
      texte:
        'Examens blancs corrigés, score de préparation, badges et rappels avant l’expiration de vos certifications.',
    },
  ];

  protected readonly etapesExemple = [
    { nom: 'AWS Cloud Practitioner', statut: 'Réussie', classe: 'reussie' },
    { nom: 'AWS Solutions Architect', statut: 'Prêt à 72 %', classe: 'en-cours' },
    { nom: 'Azure Administrator', statut: 'À venir', classe: 'a-venir' },
    { nom: 'Azure Solutions Architect', statut: 'À venir', classe: 'a-venir' },
  ];

  constructor() {
    this.certifications.populaires(4).subscribe({
      next: (c) => this.populaires.set(c),
      error: () => {
        this.populaires.set([]);
        this.erreur.set(true);
      },
    });
    this.certifications.lister({ limite: 1 }).subscribe({
      next: (p) => this.total.set(p.total),
      error: () => this.total.set(null),
    });
  }
}
