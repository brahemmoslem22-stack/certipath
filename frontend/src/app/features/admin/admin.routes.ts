import { type Routes } from '@angular/router';
import { adminGuard } from '../../core/guards/admin.guard';
import { AdminLayoutComponent } from './admin-layout.component';

/** Back-office (chargé à la demande). Chaque route est aussi protégée côté API. */
export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    component: AdminLayoutComponent,
    canActivate: [adminGuard],
    canActivateChild: [adminGuard],
    children: [
      {
        path: '',
        title: 'Back-office — CertiPath',
        loadComponent: () => import('./admin-apercu.component').then((m) => m.AdminApercuComponent),
      },
      {
        path: 'certifications',
        title: 'Certifications · Back-office',
        loadComponent: () => import('./admin-certifications.component').then((m) => m.AdminCertificationsComponent),
      },
      {
        path: 'questions',
        title: 'Questions · Back-office',
        loadComponent: () => import('./admin-questions.component').then((m) => m.AdminQuestionsComponent),
      },
      {
        path: 'ressources',
        title: 'Ressources · Back-office',
        loadComponent: () => import('./admin-ressources.component').then((m) => m.AdminRessourcesComponent),
      },
      {
        path: 'avis',
        title: 'Avis · Back-office',
        loadComponent: () => import('./admin-avis.component').then((m) => m.AdminAvisComponent),
      },
      {
        path: 'utilisateurs',
        title: 'Utilisateurs · Back-office',
        loadComponent: () => import('./admin-utilisateurs.component').then((m) => m.AdminUtilisateursComponent),
      },
      {
        path: 'messages',
        title: 'Messages · Back-office',
        loadComponent: () => import('./admin-messages.component').then((m) => m.AdminMessagesComponent),
      },
      {
        path: 'editeurs',
        title: 'Éditeurs · Back-office',
        loadComponent: () => import('./admin-editeurs.component').then((m) => m.AdminEditeursComponent),
      },
    ],
  },
];
