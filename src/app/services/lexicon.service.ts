import { Injectable, signal } from '@angular/core';

import { paletteAt } from '../data/palettes';
import { WORDS } from '../data/words';
import { LEVEL_RANK, type MottLevel } from '../models/level.model';
import type { MottWord, Palette } from '../models/word.model';

const SAVED_KEY = 'mott.saved';
const LIKED_KEY = 'mott.liked';
const EPOCH_UTC = Date.UTC(2026, 0, 1);

export function wordIndexForDate(date: Date, length: number): number {
  if (length <= 0) {
    return 0;
  }
  const utc = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const days = Math.round((utc - EPOCH_UTC) / 86_400_000);
  return ((days % length) + length) % length;
}

function readIds(key: string): string[] {
  if (typeof localStorage === 'undefined') {
    return [];
  }
  try {
    const raw = localStorage.getItem(key);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter((item): item is string => typeof item === 'string');
  } catch {
    return [];
  }
}

function writeIds(key: string, ids: readonly string[]): void {
  if (typeof localStorage === 'undefined') {
    return;
  }
  try {
    localStorage.setItem(key, JSON.stringify(ids));
  } catch {
    // Private mode can refuse storage. The session still keeps the signal.
  }
}

@Injectable({ providedIn: 'root' })
export class LexiconService {
  readonly words: readonly MottWord[] = WORDS;
  readonly total = this.words.length;

  /** Words of the day, up to the chosen level. */
  deck(level: MottLevel): readonly MottWord[] {
    const max = LEVEL_RANK[level];
    return this.words.filter((word) => LEVEL_RANK[word.level] <= max);
  }
  private readonly savedState = signal<readonly string[]>(readIds(SAVED_KEY));
  private readonly likedState = signal<readonly string[]>(readIds(LIKED_KEY));
  readonly savedIds = this.savedState.asReadonly();
  readonly likedIds = this.likedState.asReadonly();

  palette(word: MottWord): Palette {
    return paletteAt(word.palette);
  }

  byId(id: string): MottWord | undefined {
    return this.words.find((word) => word.id === id);
  }

  indexForDate(date = new Date()): number {
    return wordIndexForDate(date, this.total);
  }

  wordForDate(date = new Date(), level: MottLevel = 'beginner'): MottWord {
    const deck = this.deck(level);
    return deck[wordIndexForDate(date, deck.length)];
  }

  dateForOffset(offset: number, from = new Date()): Date {
    const date = new Date(from.getFullYear(), from.getMonth(), from.getDate());
    date.setDate(date.getDate() - offset);
    return date;
  }

  wordForOffset(offset: number, level: MottLevel = 'beginner', from = new Date()): MottWord {
    const deck = this.deck(level);
    const index = wordIndexForDate(this.dateForOffset(offset, from), deck.length);
    return deck[index];
  }

  isSaved(id: string): boolean {
    return this.savedState().includes(id);
  }

  toggleSaved(id: string): void {
    const current = this.savedState();
    const next = current.includes(id) ? current.filter((item) => item !== id) : [id, ...current];
    this.savedState.set(next);
    writeIds(SAVED_KEY, next);
  }

  toggleLiked(id: string): void {
    const current = this.likedState();
    const next = current.includes(id) ? current.filter((item) => item !== id) : [id, ...current];
    this.likedState.set(next);
    writeIds(LIKED_KEY, next);
  }

  async share(word: MottWord): Promise<'shared' | 'copied' | 'cancelled' | 'failed'> {
    const lines = [word.ce, word.latin];
    if (word.fr) {
      lines.push(`FR  ${word.fr}`);
    }
    if (word.en) {
      lines.push(`EN  ${word.en}`);
    }
    if (word.ru) {
      lines.push(`RU  ${word.ru}`);
    }
    const text = lines.join('\n');
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({ title: word.ce, text });
        return 'shared';
      }
      if (typeof navigator === 'undefined' || !navigator.clipboard) {
        return 'failed';
      }
      await navigator.clipboard.writeText(text);
      return 'copied';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return 'cancelled';
      }
      return 'failed';
    }
  }
}
