import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IonContent, IonIcon } from '@ionic/angular';

import { LexiconService } from '../services/lexicon.service';
import { ProfileService } from '../services/profile.service';

import { buildPictureRound, picturePool, type PictureQuestion } from './picture-quiz';

@Component({
  selector: 'app-picture-quiz',
  templateUrl: 'picture-quiz.page.html',
  imports: [IonContent, IonIcon],
})
export class PictureQuizPage {
  private readonly lexicon = inject(LexiconService);
  private readonly profile = inject(ProfileService);
  private readonly router = inject(Router);

  readonly questions = signal<readonly PictureQuestion[]>([]);
  readonly index = signal(0);
  readonly picked = signal<string | null>(null);
  readonly score = signal(0);
  readonly finished = signal(false);

  readonly question = computed(() => this.questions()[this.index()] ?? null);
  readonly verdict = computed(() => {
    const total = this.questions().length;
    const score = this.score();
    if (score === total) {
      return 'Tout juste.';
    }
    if (score * 2 >= total) {
      return 'Bien joué.';
    }
    return 'On réessaie ?';
  });

  constructor() {
    this.start();
  }

  leave(): void {
    void this.router.navigateByUrl('/tabs/jeux');
  }

  pick(id: string): void {
    if (this.picked()) {
      return;
    }
    this.picked.set(id);
    if (id === this.question()?.answerId) {
      this.score.update((value) => value + 1);
    }
  }

  next(): void {
    if (this.index() >= this.questions().length - 1) {
      this.finished.set(true);
      return;
    }
    this.picked.set(null);
    this.index.update((value) => value + 1);
  }

  start(): void {
    const level = this.profile.level() ?? 'beginner';
    this.questions.set(buildPictureRound(picturePool(this.lexicon.words, level)));
    this.index.set(0);
    this.picked.set(null);
    this.score.set(0);
    this.finished.set(false);
  }
}
