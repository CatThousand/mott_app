import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonIcon } from '@ionic/angular';

import { illustrationFor } from '../data/illustrations';
import { categoryLabel } from '../models/category.model';
import type { MottWord } from '../models/word.model';
import { deviceLocale, glossFor } from './gloss';

@Component({
  selector: 'app-word-list',
  templateUrl: './word-list.component.html',
  imports: [RouterLink, IonIcon],
})
export class WordListComponent {
  readonly words = input.required<readonly MottWord[]>();
  readonly todayId = input<string | null>(null);
  readonly showCategory = input(false);
  readonly empty = input('Aucun mot.');

  private readonly locale = deviceLocale();
  readonly illustrated = computed(() => this.words().some((word) => illustrationFor(word.id)));

  category(word: MottWord): string {
    return categoryLabel(word.category);
  }

  gloss(word: MottWord): string {
    return glossFor(word, this.locale);
  }

  illustration(word: MottWord): string | null {
    return illustrationFor(word.id);
  }
}
