import type { Routes } from '@angular/router';

import { TabsPage } from './tabs.page';

export const routes: Routes = [
  {
    path: 'tabs',
    component: TabsPage,
    children: [
      {
        path: 'words',
        loadComponent: () => import('../words/words.page').then((m) => m.WordsPage),
      },
      {
        path: 'categories',
        loadComponent: () => import('../categories/categories.page').then((m) => m.CategoriesPage),
      },
      {
        path: 'pratiques',
        loadComponent: () => import('../today/today.page').then((m) => m.TodayPage),
      },
      {
        path: 'jeux',
        children: [
          {
            path: '',
            pathMatch: 'full',
            loadComponent: () => import('../games/games.page').then((m) => m.GamesPage),
          },
          {
            path: 'picture',
            loadComponent: () => import('../games/picture-quiz.page').then((m) => m.PictureQuizPage),
          },
        ],
      },
      {
        path: 'profils',
        loadComponent: () => import('../profile/profile.page').then((m) => m.ProfilePage),
      },
      {
        path: 'saved',
        loadComponent: () => import('../saved/saved.page').then((m) => m.SavedPage),
      },
      {
        path: 'today',
        redirectTo: '/tabs/pratiques',
        pathMatch: 'full',
      },
      {
        path: '',
        redirectTo: '/tabs/pratiques',
        pathMatch: 'full',
      },
    ],
  },
  {
    path: '',
    redirectTo: '/tabs/pratiques',
    pathMatch: 'full',
  },
];
