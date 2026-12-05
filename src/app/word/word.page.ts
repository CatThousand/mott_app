import { Location } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { IonContent, IonIcon } from '@ionic/angular';

import { LexiconService } from '../services/lexicon.service';
import { WordCardComponent } from '../word-card/word-card.component';

@Component({
  selector: 'app-word',
  templateUrl: 'word.page.html',
  imports: [IonContent, IonIcon, WordCardComponent],
})
export class WordPage {
  private readonly lexicon = inject(LexiconService);
  private readonly location = inject(Location);
  private readonly router = inject(Router);

  readonly id = input.required<string>();
  readonly word = computed(() => this.lexicon.byId(this.id()));
  readonly saved = computed(() => {
    const current = this.word();
    return current ? this.lexicon.savedIds().includes(current.id) : false;
  });

  back(): void {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      this.location.back();
      return;
    }
    void this.router.navigateByUrl('/tabs/words');
  }
}
