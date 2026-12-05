import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonContent } from '@ionic/angular';

import { illustrationFor } from '../data/illustrations';
import { MOTT_CATEGORIES, type MottCategoryId } from '../models/category.model';
import { LEVEL_RANK } from '../models/level.model';
import { LexiconService } from '../services/lexicon.service';
import { ProfileService } from '../services/profile.service';

@Component({
  selector: 'app-categories',
  templateUrl: 'categories.page.html',
  imports: [IonContent, RouterLink],
})
export class CategoriesPage {
  private readonly lexicon = inject(LexiconService);
  private readonly profile = inject(ProfileService);

  private readonly counts = computed(() => {
    const max = LEVEL_RANK[this.profile.level() ?? 'beginner'];
    const totals = new Map<MottCategoryId, number>();
    for (const word of this.lexicon.words) {
      if (LEVEL_RANK[word.level] > max) {
        continue;
      }
      totals.set(word.category, (totals.get(word.category) ?? 0) + 1);
    }
    return totals;
  });
  readonly categories = computed(() => MOTT_CATEGORIES.filter((category) => (this.counts().get(category.id) ?? 0) > 0));

  countLabel(id: MottCategoryId): string {
    const total = this.counts().get(id) ?? 0;
    return `${total} mot${total > 1 ? 's' : ''}`;
  }

  picture(id: string): string | null {
    return illustrationFor(id);
  }

  tiles(item: (typeof MOTT_CATEGORIES)[number]): readonly string[] | null {
    if (!('tiles' in item)) {
      return null;
    }
    return item.tiles.flatMap((id) => {
      const src = illustrationFor(id);
      return src ? [src] : [];
    });
  }
}
