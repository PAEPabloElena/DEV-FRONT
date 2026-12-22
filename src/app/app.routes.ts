import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./pages/login/login').then((m) => m.Login) },
  { path: 'index', canActivate: [authGuard], loadComponent: () => import('./pages/index/index').then((m) => m.Index), children: [
    { path: 'users', loadComponent: () => import('./pages/users/users').then((m) => m.Users) },
    { path: 'discos', loadComponent: () => import('./pages/discos/discos').then((m) => m.Discos) },
    { path: 'resultados', loadComponent: () => import('./pages/resultados/resultados').then((m) => m.Resultados) },
    { path: 'clasificacion', loadComponent: () => import('./pages/clasificacion/clasificacion').then((m) => m.Clasificacion) },
    { path: 'ui-demo', loadComponent: () => import('./pages/ui-demo/ui-demo').then((m) => m.UiDemo) },
    { path: '**', redirectTo: '' },
  ] },
  { path: 'ui-demo', loadComponent: () => import('./pages/ui-demo/ui-demo').then((m) => m.UiDemo) },
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: '**', redirectTo: 'login' },
];
