import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { IonContent, IonIcon } from '@ionic/angular';

import { isMottCategoryId, MOTT_CATEGORIES, type MottCategoryId } from '../models/category.model';
import { LEVEL_OPTIONS, LEVEL_RANK, levelLabel, type MottLevel } from '../models/level.model';
import { LexiconService } from '../services/lexicon.service';
import { ProfileService } from '../services/profile.service';
import { WordListComponent } from '../word-list/word-list.component';

@Component({
  selector: 'app-words',
  templateUrl: 'words.page.html',
  imports: [IonContent, IonIcon, WordListComponent],
})
export class WordsPage {
  private readonly lexicon = inject(LexiconService);
  private readonly profile = inject(ProfileService);
  private readonly route = inject(ActivatedRoute);

  readonly levels = LEVEL_OPTIONS;
  readonly query = signal('');
  readonly category = signal<MottCategoryId | 'all'>('all');
  private readonly levelPick = signal<MottLevel | null>(null);

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const category = params.get('category');
      if (isMottCategoryId(category)) {
        this.category.set(category);
      }
    });
  }

  readonly level = computed(() => this.levelPick() ?? this.profile.level() ?? 'beginner');
  readonly categories = computed(() => {
    const max = LEVEL_RANK[this.level()];
    return MOTT_CATEGORIES.filter((category) =>
      this.lexicon.words.some((word) => word.category === category.id && LEVEL_RANK[word.level] <= max),
    );
  });
  readonly levelName = computed(() => levelLabel(this.level()));
  readonly profileName = computed(() => levelLabel(this.profile.level() ?? 'beginner'));
  readonly todayId = computed(() => this.lexicon.wordForDate(new Date(), this.profile.level() ?? 'beginner').id);
  readonly count = computed(() => {
    const total = this.filtered().length;
    return `${total} mot${total > 1 ? 's' : ''}`;
  });
  readonly filtered = computed(() => {
    const needle = this.query().trim().toLocaleLowerCase('fr');
    if (needle) {
      return this.lexicon.words.filter((word) =>
        [word.ce, word.latin, word.fr, word.ru ?? '', word.en ?? ''].some((value) =>
          value.toLocaleLowerCase('fr').includes(needle),
        ),
      );
    }

    const category = this.category();
    const max = LEVEL_RANK[this.level()];
    return this.lexicon.words.filter((word) => {
      if (LEVEL_RANK[word.level] > max) {
        return false;
      }
      return category === 'all' || word.category === category;
    });
  });

  chooseLevel(level: MottLevel): void {
    this.levelPick.set(level);
    const category = this.category();
    if (category !== 'all' && !this.categories().some((item) => item.id === category)) {
      this.category.set('all');
    }
  }

  chooseCategory(category: MottCategoryId | 'all'): void {
    this.category.set(category);
  }

  onQuery(event: Event): void {
    const target = event.target;
    this.query.set(target instanceof HTMLInputElement ? target.value : '');
  }

  clear(): void {
    this.query.set('');
  }
}
