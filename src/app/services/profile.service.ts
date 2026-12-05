import { Injectable, signal } from '@angular/core';

import { isMottLevel, type MottLevel } from '../models/level.model';

const LEVEL_KEY = 'mott.level';

function readLevel(): MottLevel | null {
  if (typeof localStorage === 'undefined') {
    return null;
  }
  try {
    const raw = localStorage.getItem(LEVEL_KEY);
    return isMottLevel(raw) ? raw : null;
  } catch {
    return null;
  }
}

function writeLevel(level: MottLevel): void {
  if (typeof localStorage === 'undefined') {
    return;
  }
  try {
    localStorage.setItem(LEVEL_KEY, level);
  } catch {
    // Private mode can refuse storage. The session still keeps the signal.
  }
}

@Injectable({ providedIn: 'root' })
export class ProfileService {
  private readonly levelState = signal<MottLevel | null>(readLevel());

  /** Chosen on first launch. Null until onboarding is finished. */
  readonly level = this.levelState.asReadonly();

  setLevel(level: MottLevel): void {
    this.levelState.set(level);
    writeLevel(level);
  }
}
