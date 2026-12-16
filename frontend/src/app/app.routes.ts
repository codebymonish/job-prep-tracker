import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';
import { adminGuard } from './core/guards/admin.guard';
import { environment } from '../environments/environment';

export const routes: Routes = [
  { path: '', redirectTo: '/dashboard', pathMatch: 'full' },
  {
    path: 'auth',
    children: [
      {
        path: 'login',
        canActivate: [guestGuard],
        loadComponent: () => import('./features/auth/login/login.component').then(m => m.LoginComponent)
      },
      {
        path: 'register',
        redirectTo: 'login',
        pathMatch: 'full'
      },
      {
        path: 'forgot-password',
        canActivate: [guestGuard],
        loadComponent: () => import('./features/auth/forgot-password/forgot-password.component').then(m => m.ForgotPasswordComponent)
      },
      {
        path: 'verify',
        loadComponent: () => import('./features/auth/verify/verify.component').then(m => m.VerifyComponent)
      },
      {
        path: 'password-reset',
        loadComponent: () => import('./features/auth/reset-password/reset-password.component').then(m => m.ResetPasswordComponent)
      },
      {
        path: 'reset-password',
        loadComponent: () => import('./features/auth/reset-password/reset-password.component').then(m => m.ResetPasswordComponent)
      }
    ]
  },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent)
  },
  {
    path: 'applications',
    canActivate: [authGuard],
    loadChildren: () => import('./features/applications/applications.routes')
      .then(m => m.APPLICATION_ROUTES)
  },
  {
    path: 'readiness',
    canActivate: [authGuard],
    loadComponent: () => import('./features/readiness/readiness.component').then(m => m.ReadinessComponent)
  },
  {
    path: 'profile',
    canActivate: [authGuard],
    loadComponent: () => import('./features/profile/profile.component').then(m => m.ProfileComponent)
  },
  {
    path: 'settings',
    canActivate: [authGuard],
    loadComponent: () => import('./features/settings/settings.component').then(m => m.SettingsComponent)
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () => import('./features/admin/admin.component').then(m => m.AdminComponent)
  },
  ...(environment.production ? [] : [{
    path: 'e2e/auth-test-harness',
    canActivate: [authGuard],
    loadComponent: () => import('./features/e2e-support/auth-test-harness.component').then(m => m.AuthTestHarnessComponent)
  }]),
  { path: '**', redirectTo: '/dashboard' }
];
