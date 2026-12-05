import { DOCUMENT } from '@angular/common';
import {
  Component,
  type EmbeddedViewRef,
  HostListener,
  type OnDestroy,
  type TemplateRef,
  ViewContainerRef,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { IonIcon } from '@ionic/angular';

import { illustrationFor } from '../data/illustrations';
import type { MottWord } from '../models/word.model';
import { LexiconService } from '../services/lexicon.service';
import { PronunciationService } from '../services/pronunciation.service';
import { deviceLocale, glossFor, posMark } from '../word-list/gloss';
import { ipaFor } from '../word-list/ipa';

@Component({
  selector: 'app-word-card',
  templateUrl: './word-card.component.html',
  host: { class: 'word-card-host' },
  imports: [IonIcon],
})
export class WordCardComponent implements OnDestroy {
  private readonly lexicon = inject(LexiconService);
  private readonly pronunciation = inject(PronunciationService);
  private readonly viewContainer = inject(ViewContainerRef);
  private readonly document = inject(DOCUMENT);
  private readonly infoSheet = viewChild.required<TemplateRef<unknown>>('infoSheet');
  private copiedTimer = 0;
  private infoView: EmbeddedViewRef<unknown> | null = null;

  readonly word = input.required<MottWord>();
  readonly saved = input(false);
  /** False while this card sits off-screen in the reel. */
  readonly active = input(true);

  readonly copied = signal(false);
  readonly infoOpen = signal(false);
  readonly liked = computed(() => this.lexicon.likedIds().includes(this.word().id));
  readonly hasAudio = computed(() => this.pronunciation.has(this.word().id));
  readonly illustration = computed(() => illustrationFor(this.word().id));
  readonly long = computed(() => this.word().ce.length > 8);
  readonly gloss = computed(() => glossFor(this.word(), deviceLocale()));
  readonly ipa = computed(() => ipaFor(this.word().ce));
  readonly mark = computed(() => posMark(this.word().pos));

  constructor() {
    effect(() => {
      if (!this.active()) {
        this.closeInfo();
      }
    });
  }

  ngOnDestroy(): void {
    clearTimeout(this.copiedTimer);
    this.destroyInfo();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeInfo();
  }

  playWord(): void {
    void this.pronunciation.play(this.word().id);
  }

  toggleSaved(): void {
    this.lexicon.toggleSaved(this.word().id);
  }

  toggleLiked(): void {
    this.lexicon.toggleLiked(this.word().id);
  }

  toggleInfo(): void {
    if (this.infoView) {
      this.closeInfo();
      return;
    }
    const view = this.viewContainer.createEmbeddedView(this.infoSheet());
    view.detectChanges();
    const host = this.document.querySelector('ion-app') ?? this.document.body;
    for (const node of view.rootNodes) {
      host.appendChild(node);
    }
    this.infoView = view;
    this.infoOpen.set(true);
    host.querySelector<HTMLElement>('.word-sheet-close')?.focus();
  }

  closeInfo(): void {
    this.destroyInfo();
    this.infoOpen.set(false);
  }

  async shareWord(): Promise<void> {
    const result = await this.lexicon.share(this.word());
    if (result !== 'copied') {
      return;
    }
    this.copied.set(true);
    clearTimeout(this.copiedTimer);
    this.copiedTimer = window.setTimeout(() => this.copied.set(false), 1400);
  }

  private destroyInfo(): void {
    this.infoView?.destroy();
    this.infoView = null;
  }
}
