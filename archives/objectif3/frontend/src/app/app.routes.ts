import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { adminMatchGuard } from './core/guards/admin.guard';

export const routes: Routes = [
  {
    path: '',
    title: 'CertiPath — Le GPS de carrière des certifications IT & Télécom',
    loadComponent: () => import('./features/accueil/accueil.component').then((m) => m.AccueilComponent),
  },
  {
    path: 'certifications',
    title: 'Catalogue des certifications — CertiPath',
    loadComponent: () => import('./features/catalogue/catalogue.component').then((m) => m.CatalogueComponent),
  },
  {
    path: 'certifications/:id',
    title: 'Fiche certification — CertiPath',
    loadComponent: () =>
      import('./features/fiche-certification/fiche-certification.component').then((m) => m.FicheCertificationComponent),
  },
  {
    // Public : un visiteur obtient un aperçu, un membre enregistre son parcours
    path: 'parcours/nouveau',
    title: 'Générer mon parcours — CertiPath',
    loadComponent: () => import('./features/questionnaire/questionnaire.component').then((m) => m.QuestionnaireComponent),
  },
  {
    path: 'parcours/:id',
    title: 'Mon parcours — CertiPath',
    canActivate: [authGuard],
    loadComponent: () => import('./features/parcours/parcours.component').then((m) => m.ParcoursComponent),
  },
  {
    path: 'ressources',
    title: 'Ressources gratuites — CertiPath',
    loadComponent: () => import('./features/ressources/ressources.component').then((m) => m.RessourcesComponent),
  },
  {
    path: 'examens',
    title: 'Examens blancs — CertiPath',
    loadComponent: () =>
      import('./features/examens/examens-accueil.component').then((m) => m.ExamensAccueilComponent),
  },
  {
    path: 'examens/:id',
    title: 'Examen blanc — CertiPath',
    canActivate: [authGuard],
    loadComponent: () => import('./features/examens/examen.component').then((m) => m.ExamenComponent),
  },
  {
    path: 'tableau-de-bord',
    title: 'Tableau de bord — CertiPath',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/tableau-de-bord/tableau-de-bord.component').then((m) => m.TableauDeBordComponent),
  },
  {
    path: 'a-propos',
    title: 'À propos, FAQ et contact — CertiPath',
    loadComponent: () => import('./features/a-propos/a-propos.component').then((m) => m.AProposComponent),
  },
  {
    path: 'connexion',
    title: 'Connexion — CertiPath',
    loadComponent: () => import('./features/auth/connexion.component').then((m) => m.ConnexionComponent),
  },
  {
    path: 'inscription',
    title: 'Inscription — CertiPath',
    loadComponent: () => import('./features/auth/inscription.component').then((m) => m.InscriptionComponent),
  },
  {
    // Back-office chargé à la demande, uniquement pour le rôle ADMIN
    path: 'admin',
    canMatch: [adminMatchGuard],
    loadChildren: () => import('./features/admin/admin.routes').then((m) => m.ADMIN_ROUTES),
  },
  {
    path: '**',
    title: 'Page introuvable — CertiPath',
    loadComponent: () => import('./features/introuvable/introuvable.component').then((m) => m.IntrouvableComponent),
  },
];
