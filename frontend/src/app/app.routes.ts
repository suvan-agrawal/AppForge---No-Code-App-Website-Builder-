import { Routes } from '@angular/router';

import { AuthComponent } from './auth/auth.component';
import { authGuard } from './core/auth.guard';
import { ProjectsComponent } from './projects/projects.component';

export const routes: Routes = [
  { path: 'login', component: AuthComponent, data: { mode: 'login' } },
  { path: 'register', component: AuthComponent, data: { mode: 'register' } },
  { path: 'projects', component: ProjectsComponent, canActivate: [authGuard] },
  {
    path: 'projects/:id/builder',
    canActivate: [authGuard],
    // Lazy-loaded: the builder code is only downloaded when someone opens it
    loadComponent: () => import('./builder/builder.component').then((m) => m.BuilderComponent),
  },
  {
    path: 'site/:slug',
    loadComponent: () => import('./site/site.component').then((m) => m.SiteComponent),
  },
  {
    path: 'site/:slug/:path',
    loadComponent: () => import('./site/site.component').then((m) => m.SiteComponent),
  },
  { path: '', pathMatch: 'full', redirectTo: 'projects' },
  { path: '**', redirectTo: 'projects' },
];
