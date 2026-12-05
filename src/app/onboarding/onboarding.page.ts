import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular';

import { LEVEL_OPTIONS, type MottLevel } from '../models/level.model';
import { ProfileService } from '../services/profile.service';

@Component({
  selector: 'app-onboarding',
  templateUrl: 'onboarding.page.html',
  imports: [IonContent],
})
export class OnboardingPage {
  private readonly profile = inject(ProfileService);
  private readonly router = inject(Router);

  readonly options = LEVEL_OPTIONS;
  readonly selected = signal<MottLevel | null>(null);

  choose(level: MottLevel): void {
    this.selected.set(level);
  }

  continue(): void {
    const level = this.selected();
    if (!level) {
      return;
    }
    this.profile.setLevel(level);
    void this.router.navigateByUrl('/tabs/pratiques');
  }
}
