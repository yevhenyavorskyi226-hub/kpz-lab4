import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth-guard';
import { roleGuard } from './core/auth/role-guard';
import { DISPATCH_ROLES } from './core/auth/roles';
import { AuthCallbackPage } from './features/auth/auth-callback-page/auth-callback-page';
import { LoginPage } from './features/auth/login-page/login-page';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'requests' },
  // Вхід і обробка повернення з Keycloak — у початковому bundle: з них починається робота.
  { path: 'login', component: LoginPage, title: 'Вхід' },
  { path: 'auth/callback', component: AuthCallbackPage, title: 'Вхід…' },
  {
    path: 'requests',
    canMatch: [authGuard],
    loadChildren: () => import('./features/requests/requests.routes'),
  },
  {
    path: 'schedule',
    canMatch: [authGuard],
    canActivate: [roleGuard],
    data: { roles: DISPATCH_ROLES },
    title: 'Календар майстрів',
    loadComponent: () => import('./features/schedule/schedule-page/schedule-page').then(m => m.SchedulePage),
  },
  {
    path: 'forbidden',
    title: 'Немає доступу',
    loadComponent: () => import('./features/errors/forbidden-page/forbidden-page').then(m => m.ForbiddenPage),
  },
  {
    path: 'not-found',
    title: 'Сторінку не знайдено',
    loadComponent: () => import('./features/errors/not-found-page/not-found-page').then(m => m.NotFoundPage),
  },
  {
    path: '**',
    title: 'Сторінку не знайдено',
    loadComponent: () => import('./features/errors/not-found-page/not-found-page').then(m => m.NotFoundPage),
  },
];
