import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';

import { ProfileService } from '../services/profile.service';

/** Sends a first launch to onboarding before the rest of the app. */
export const levelGuard: CanActivateFn = () => {
  if (inject(ProfileService).level()) {
    return true;
  }
  return inject(Router).createUrlTree(['/onboarding']);
};

/** Skips the question once a level is already stored. */
export const onboardingGuard: CanActivateFn = () => {
  if (inject(ProfileService).level()) {
    return inject(Router).createUrlTree(['/tabs/pratiques']);
  }
  return true;
};
