import { Component, computed, inject } from '@angular/core';
import { IonContent } from '@ionic/angular';

import { LEVEL_OPTIONS, type MottLevel } from '../models/level.model';
import { LexiconService } from '../services/lexicon.service';
import { ProfileService } from '../services/profile.service';
import { WordListComponent } from '../word-list/word-list.component';

@Component({
  selector: 'app-profile',
  templateUrl: 'profile.page.html',
  imports: [IonContent, WordListComponent],
})
export class ProfilePage {
  private readonly lexicon = inject(LexiconService);
  private readonly profile = inject(ProfileService);

  readonly levels = LEVEL_OPTIONS;
  readonly level = computed(() => this.profile.level() ?? 'beginner');
  readonly words = computed(() => {
    const ids = new Set(this.lexicon.savedIds());
    return this.lexicon.words.filter((word) => ids.has(word.id));
  });
  readonly todayId = computed(() => this.lexicon.wordForDate(new Date(), this.level()).id);

  choose(level: MottLevel): void {
    this.profile.setLevel(level);
  }
}
