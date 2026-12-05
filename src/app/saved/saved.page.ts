import { Component, computed, inject } from '@angular/core';
import { IonContent } from '@ionic/angular';

import { LexiconService } from '../services/lexicon.service';
import { ProfileService } from '../services/profile.service';
import { WordListComponent } from '../word-list/word-list.component';

@Component({
  selector: 'app-saved',
  templateUrl: 'saved.page.html',
  imports: [IonContent, WordListComponent],
})
export class SavedPage {
  private readonly lexicon = inject(LexiconService);
  private readonly profile = inject(ProfileService);

  readonly words = computed(() => {
    const ids = new Set(this.lexicon.savedIds());
    return this.lexicon.words.filter((word) => ids.has(word.id));
  });
  readonly todayId = computed(() => this.lexicon.wordForDate(new Date(), this.profile.level() ?? 'beginner').id);
}
