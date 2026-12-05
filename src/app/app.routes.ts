import type { Routes } from '@angular/router';

import { levelGuard, onboardingGuard } from './onboarding/level.guard';

export const routes: Routes = [
  {
    path: 'onboarding',
    canActivate: [onboardingGuard],
    loadComponent: () => import('./onboarding/onboarding.page').then((m) => m.OnboardingPage),
  },
  {
    path: 'word/:id',
    canActivate: [levelGuard],
    loadComponent: () => import('./word/word.page').then((m) => m.WordPage),
  },
  {
    path: 'studio',
    canActivate: [levelGuard],
    loadComponent: () => import('./studio/studio.page').then((m) => m.StudioPage),
  },
  {
    path: '',
    canActivate: [levelGuard],
    loadChildren: () => import('./tabs/tabs.routes').then((m) => m.routes),
  },
];
