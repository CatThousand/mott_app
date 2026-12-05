import {
  Component,
  HostListener,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
  type ElementRef,
  type OnDestroy,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { IonContent, IonIcon } from '@ionic/angular';

import { categoryLabel, isMottCategoryId, type MottCategoryId } from '../models/category.model';
import { LEVEL_RANK, type MottLevel } from '../models/level.model';
import type { MottWord } from '../models/word.model';
import { LexiconService } from '../services/lexicon.service';
import { ProfileService } from '../services/profile.service';
import { WordCardComponent } from '../word-card/word-card.component';

type CardRole = 'newer' | 'current' | 'older';
type SettleDir = 'idle' | 'older' | 'newer';

interface DeckCard {
  offset: number;
  role: CardRole;
  word: MottWord;
  saved: boolean;
  transform: string;
  z: number;
}

@Component({
  selector: 'app-today',
  templateUrl: 'today.page.html',
  imports: [IonContent, IonIcon, WordCardComponent],
})
export class TodayPage implements OnDestroy {
  private readonly lexicon = inject(LexiconService);
  private readonly profile = inject(ProfileService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly stack = viewChild<ElementRef<HTMLElement>>('stack');
  private startY = 0;
  private tracking = false;
  private timer = 0;

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const value = params.get('category');
      const next = isMottCategoryId(value) ? value : null;
      if (next !== this.theme()) {
        this.backToToday();
      }
      this.theme.set(next);
    });
    afterNextRender(() => {
      this.measure();
      requestAnimationFrame(() => this.ready.set(true));
    });
  }

  ngOnDestroy(): void {
    window.clearTimeout(this.timer);
  }

  readonly offset = signal(0);
  readonly drag = signal(0);
  readonly dragging = signal(false);
  readonly settle = signal<SettleDir>('idle');
  readonly instant = signal(false);
  readonly ready = signal(false);
  readonly motion = signal('0.58s');
  readonly theme = signal<MottCategoryId | null>(null);
  readonly themeName = computed(() => {
    const theme = this.theme();
    return theme ? categoryLabel(theme) : '';
  });
  readonly themeDeck = computed(() => {
    const theme = this.theme();
    if (!theme) {
      return [];
    }
    const max = LEVEL_RANK[this.profile.level() ?? 'beginner'];
    return this.lexicon.words.filter((word) => word.category === theme && LEVEL_RANK[word.level] <= max);
  });

  private readonly travel = signal(1200);

  readonly cards = computed(() => this.buildCards());

  @HostListener('window:keydown', ['$event'])
  onKey(event: KeyboardEvent): void {
    if (!this.router.url.includes('/tabs/pratiques') || this.dragging() || this.settle() !== 'idle') {
      return;
    }
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') {
      return;
    }
    event.preventDefault();
    if (event.key === 'ArrowUp') {
      this.older();
    } else {
      this.newer();
    }
  }

  @HostListener('window:resize')
  onResize(): void {
    this.measure();
  }

  ionViewDidEnter(): void {
    this.measure();
    requestAnimationFrame(() => this.ready.set(true));
  }

  down(event: PointerEvent): void {
    if (event.button !== 0 || this.settle() !== 'idle') {
      return;
    }
    const target = event.target;
    if (target instanceof Element && target.closest('button')) {
      return;
    }
    this.measure();
    this.tracking = true;
    this.startY = event.clientY;
    this.dragging.set(true);
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  }

  move(event: PointerEvent): void {
    if (!this.tracking) {
      return;
    }
    let delta = event.clientY - this.startY;
    if (delta < 0 && !this.canOlder()) {
      delta *= 0.28;
    }
    if (delta > 0 && !this.canNewer()) {
      delta *= 0.28;
    }
    const limit = this.travel();
    this.drag.set(Math.max(-limit, Math.min(limit, delta)));
  }

  up(): void {
    if (!this.tracking) {
      return;
    }
    const delta = this.drag();
    this.tracking = false;
    this.dragging.set(false);
    const dir: SettleDir = delta < -64 && this.canOlder() ? 'older' : delta > 64 && this.canNewer() ? 'newer' : 'idle';
    requestAnimationFrame(() => {
      if (this.tracking || this.settle() !== 'idle') {
        return;
      }
      if (dir === 'idle') {
        this.settleMs(this.drag());
        this.drag.set(0);
        return;
      }
      this.begin(dir);
    });
  }

  settled(event: TransitionEvent): void {
    if (event.propertyName !== 'transform' || this.settle() === 'idle') {
      return;
    }
    const role = (event.target as HTMLElement).dataset['role'];
    if (this.settle() === 'older' && role === 'current') {
      this.finish();
    }
    if (this.settle() === 'newer' && role === 'newer') {
      this.finish();
    }
  }

  older(): void {
    if (!this.canOlder() || this.settle() !== 'idle') {
      return;
    }
    this.begin('older');
  }

  newer(): void {
    if (!this.canNewer() || this.settle() !== 'idle') {
      return;
    }
    this.begin('newer');
  }

  backToToday(): void {
    window.clearTimeout(this.timer);
    this.tracking = false;
    this.dragging.set(false);
    this.settle.set('idle');
    this.drag.set(0);
    this.instant.set(true);
    this.offset.set(0);
    this.releaseInstant();
  }

  leaveTheme(): void {
    void this.router.navigateByUrl('/tabs/categories');
  }

  private begin(dir: Exclude<SettleDir, 'idle'>): void {
    if (this.prefersReducedMotion()) {
      this.drag.set(0);
      this.offset.update((value) => value + (dir === 'older' ? 1 : -1));
      return;
    }
    this.measure();
    const ms = this.settleMs(this.travel() - Math.abs(this.drag()));
    this.settle.set(dir);
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.finish(), ms + 120);
  }

  private finish(): void {
    const dir = this.settle();
    if (dir === 'idle') {
      return;
    }
    window.clearTimeout(this.timer);
    this.settle.set('idle');
    this.drag.set(0);
    this.instant.set(true);
    this.offset.update((value) => value + (dir === 'older' ? 1 : -1));
    this.releaseInstant();
  }

  private releaseInstant(): void {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => this.instant.set(false));
    });
  }

  private measure(): void {
    const stack = this.stack()?.nativeElement;
    if (!stack) {
      return;
    }
    const height = stack.getBoundingClientRect().height;
    if (height < 40) {
      return;
    }
    this.travel.set(height);
  }

  private buildCards(): DeckCard[] {
    const offset = this.offset();
    const level = this.deckLevel();
    const themed = this.theme() ? this.themeDeck() : null;
    const length = themed ? themed.length : this.lexicon.deck(level).length;
    if (length === 0) {
      return [];
    }
    const savedIds = this.lexicon.savedIds();
    const specs: { offset: number; role: CardRole }[] = [];
    if (offset > 0) {
      specs.push({ offset: offset - 1, role: 'newer' });
    }
    specs.push({ offset, role: 'current' });
    if (offset < length - 1) {
      specs.push({ offset: offset + 1, role: 'older' });
    }
    return specs.map((spec) => {
      const word = themed ? themed[spec.offset] : this.lexicon.wordForOffset(spec.offset, level);
      return {
        ...spec,
        word,
        saved: savedIds.includes(word.id),
        transform: this.transformFor(spec.role),
        z: spec.role === 'newer' ? 3 : spec.role === 'current' ? 2 : 1,
      };
    });
  }

  /** Cards are one viewport apart and move together, like a vertical reel. */
  private transformFor(role: CardRole): string {
    const settle = this.settle();
    if (settle === 'older') {
      if (role === 'older') return 'translateY(0px)';
      if (role === 'current') return 'translateY(-100%)';
      return 'translateY(-200%)';
    }
    if (settle === 'newer') {
      if (role === 'newer') return 'translateY(0px)';
      if (role === 'current') return 'translateY(100%)';
      return 'translateY(200%)';
    }
    const drag = this.px(this.drag());
    if (role === 'older') return `translateY(calc(100% + ${drag}))`;
    if (role === 'newer') return `translateY(calc(-100% + ${drag}))`;
    return `translateY(${drag})`;
  }

  private px(y: number): string {
    return `${(Math.round(y * 100) / 100).toString()}px`;
  }

  /** Ease the remaining distance: a full page lasts ~580ms, a short snap is quicker. */
  private settleMs(distance: number): number {
    const span = Math.max(1, this.travel());
    const ratio = Math.min(1, Math.abs(distance) / span);
    const ms = Math.round(240 + 340 * ratio);
    this.motion.set(`${ms}ms`);
    return ms;
  }

  private deckLevel(): MottLevel {
    return this.profile.level() ?? 'beginner';
  }

  private deckLength(): number {
    return this.theme() ? this.themeDeck().length : this.lexicon.deck(this.deckLevel()).length;
  }

  private canOlder(): boolean {
    return this.offset() < this.deckLength() - 1;
  }

  private canNewer(): boolean {
    return this.offset() > 0;
  }

  private prefersReducedMotion(): boolean {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
}
