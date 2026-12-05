import { Injectable, signal } from '@angular/core';

import { parseManifest } from '../studio/studio-queue';

@Injectable({ providedIn: 'root' })
export class PronunciationService {
  private readonly recordedState = signal<ReadonlySet<string>>(new Set());
  private audio: HTMLAudioElement | null = null;
  private local = false;

  constructor() {
    void this.load();
  }

  readonly recorded = this.recordedState.asReadonly();

  has(id: string): boolean {
    return this.recordedState().has(id);
  }

  /** Disk is ahead of the manifest fetched at startup. */
  replace(ids: readonly string[]): void {
    this.local = true;
    this.recordedState.set(new Set(ids));
  }

  async play(id: string): Promise<void> {
    if (!this.has(id)) {
      return;
    }
    this.audio?.pause();
    const audio = new Audio(`assets/audio/${encodeURIComponent(id)}.webm`);
    this.audio = audio;
    try {
      await audio.play();
    } catch {
      // A missing file or a blocked play leaves the button in place.
    }
  }

  private async load(): Promise<void> {
    try {
      const response = await fetch('assets/audio/manifest.json', { cache: 'no-store' });
      if (!response.ok || this.local) {
        return;
      }
      const data: unknown = await response.json();
      if (this.local) {
        return;
      }
      this.recordedState.set(new Set(parseManifest(data)));
    } catch {
      // Cards stay silent when the manifest cannot be read.
    }
  }
}
