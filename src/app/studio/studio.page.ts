import { Location } from '@angular/common';
import { Component, HostListener, computed, inject, signal, type OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { IonContent, IonIcon } from '@ionic/angular';

import { categoryLabel, isMottCategoryId, MOTT_CATEGORIES, type MottCategoryId } from '../models/category.model';
import type { MottWord } from '../models/word.model';
import { LexiconService } from '../services/lexicon.service';
import { PronunciationService } from '../services/pronunciation.service';
import { StudioStorageService } from '../services/studio-storage.service';

import { firstMissingIndex, manifestIds, nextMissingIndex, sameIds } from './studio-queue';

const CATEGORY_KEY = 'mott.studio.category';

type FolderState = 'opening' | 'absent' | 'locked' | 'ready';
type Phase = 'idle' | 'recording' | 'review' | 'saving';

const CLIP_TYPE = 'audio/webm;codecs=opus';

@Component({
  selector: 'app-studio',
  templateUrl: 'studio.page.html',
  imports: [IonContent, IonIcon],
})
export class StudioPage implements OnDestroy {
  private readonly lexicon = inject(LexiconService);
  private readonly storage = inject(StudioStorageService);
  private readonly pronunciation = inject(PronunciationService);
  private readonly router = inject(Router);
  private readonly location = inject(Location);

  private directory: FileSystemDirectoryHandle | null = null;
  private stream: MediaStream | null = null;
  private recorder: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private take: Blob | null = null;
  private preview: HTMLAudioElement | null = null;
  private previewUrl: string | null = null;
  private discardOnStop = false;
  private startedAt = 0;
  private tick = 0;

  readonly categories = MOTT_CATEGORIES;
  readonly folder = signal<FolderState>('opening');
  readonly directoryName = signal('');
  readonly phase = signal<Phase>('idle');
  readonly index = signal(0);
  readonly recorded = signal<ReadonlySet<string>>(new Set());
  readonly category = signal<MottCategoryId | 'all'>(readCategory());
  readonly query = signal('');
  readonly error = signal('');
  readonly elapsed = signal(0);

  readonly queue = computed(() => {
    const category = this.category();
    if (category === 'all') {
      return this.lexicon.words;
    }
    return this.lexicon.words.filter((word) => word.category === category);
  });
  readonly queueIds = computed(() => this.queue().map((word) => word.id));
  readonly total = computed(() => this.queue().length);
  readonly word = computed(() => this.queue()[this.index()]);
  readonly done = computed(() => {
    const recorded = this.recorded();
    return this.queue().reduce((count, item) => count + (recorded.has(item.id) ? 1 : 0), 0);
  });
  readonly progress = computed(() => {
    const base = `${this.done()} / ${this.total()}`;
    const category = this.category();
    return category === 'all' ? base : `${base} · ${categoryLabel(category)}`;
  });
  readonly theme = computed(() => {
    const word = this.word();
    return word ? categoryLabel(word.category) : '';
  });
  readonly canSkip = computed(() => nextMissingIndex(this.queueIds(), this.recorded(), this.index()) !== this.index());
  readonly openByCategory = computed(() => {
    const recorded = this.recorded();
    const counts = new Map<MottCategoryId | 'all', number>();
    let open = 0;
    for (const word of this.lexicon.words) {
      if (recorded.has(word.id)) {
        continue;
      }
      open += 1;
      counts.set(word.category, (counts.get(word.category) ?? 0) + 1);
    }
    counts.set('all', open);
    return counts;
  });
  readonly long = computed(() => (this.word()?.ce.length ?? 0) > 8);
  readonly matches = computed(() => {
    const needle = this.query().trim().toLocaleLowerCase('fr');
    if (!needle) {
      return [];
    }
    const hits: MottWord[] = [];
    for (const item of this.lexicon.words) {
      const haystack = [item.ce, item.latin, item.fr, item.ru ?? '', item.en ?? ''].join('\n').toLocaleLowerCase('fr');
      if (!haystack.includes(needle)) {
        continue;
      }
      hits.push(item);
      if (hits.length === 6) {
        break;
      }
    }
    return hits;
  });
  readonly elapsedLabel = computed(() => (this.elapsed() / 1000).toFixed(1).replace('.', ','));
  readonly status = computed(() => {
    const phase = this.phase();
    if (phase === 'recording') {
      return 'Enregistrement…';
    }
    if (phase === 'review') {
      return 'Écoute la prise, puis Entrée pour la garder.';
    }
    if (phase === 'saving') {
      return 'Écriture…';
    }
    const current = this.word();
    if (current && this.recorded().has(current.id) && this.done() === this.total()) {
      return this.category() === 'all'
        ? 'Tous les mots ont un enregistrement. Espace pour reprendre celui-ci.'
        : 'Cette catégorie est notée. Espace pour reprendre celui-ci.';
    }
    if (current && this.recorded().has(current.id)) {
      return this.canSkip()
        ? 'Déjà enregistré. Espace pour reprendre, S pour passer.'
        : 'Déjà enregistré. Espace pour reprendre.';
    }
    return 'Espace pour enregistrer.';
  });

  constructor() {
    void this.restore();
  }

  ngOnDestroy(): void {
    this.discardOnStop = true;
    this.stopRecorder();
    this.stream?.getTracks().forEach((track) => track.stop());
    this.clearTake();
    this.stopTimer();
  }

  @HostListener('window:keydown', ['$event'])
  onKey(event: KeyboardEvent): void {
    if (!this.router.url.startsWith('/studio') || event.repeat || this.folder() !== 'ready') {
      return;
    }
    const target = event.target;
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
      return;
    }
    const onButton = target instanceof HTMLButtonElement;
    if (event.key === ' ' && !onButton) {
      event.preventDefault();
      void this.toggleRecord();
      return;
    }
    if (event.key === 'Enter' && !onButton) {
      event.preventDefault();
      void this.keep();
      return;
    }
    if ((event.key === 'r' || event.key === 'R') && !event.metaKey && !event.ctrlKey && !event.altKey) {
      event.preventDefault();
      this.redo();
      return;
    }
    if ((event.key === 's' || event.key === 'S') && !event.metaKey && !event.ctrlKey && !event.altKey) {
      event.preventDefault();
      this.skip();
      return;
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      this.step(1);
      return;
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.step(-1);
    }
  }

  back(): void {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      this.location.back();
      return;
    }
    void this.router.navigateByUrl('/tabs/pratiques');
  }

  async chooseFolder(): Promise<void> {
    this.error.set('');
    try {
      const directory = await this.storage.pickDirectory();
      await this.storage.remember(directory);
      this.abandonTake();
      this.directory = directory;
      await this.activate(directory);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return;
      }
      this.error.set(
        error instanceof Error && error.message === 'unsupported'
          ? 'Ouvre cette page dans Chrome ou Edge pour choisir le dossier.'
          : 'Le dossier n’a pas pu être ouvert.',
      );
    }
  }

  async resumeFolder(): Promise<void> {
    const directory = this.directory;
    if (!directory) {
      await this.chooseFolder();
      return;
    }
    this.error.set('');
    try {
      const state = await this.storage.requestPermission(directory);
      if (state !== 'granted') {
        this.error.set('Chrome n’a pas donné le droit d’écrire dans le dossier.');
        return;
      }
      await this.activate(directory);
    } catch {
      this.error.set('Le dossier n’a pas pu être ouvert.');
    }
  }

  onQuery(event: Event): void {
    const target = event.target;
    this.query.set(target instanceof HTMLInputElement ? target.value : '');
  }

  chooseCategory(category: MottCategoryId | 'all'): void {
    if (this.phase() === 'saving' || category === this.category()) {
      return;
    }
    this.abandonTake();
    this.category.set(category);
    writeCategory(category);
    this.index.set(firstMissingIndex(this.queueIds(), this.recorded()));
    this.query.set('');
  }

  openCount(id: MottCategoryId | 'all'): number {
    return this.openByCategory().get(id) ?? 0;
  }

  matchLabel(word: MottWord): string {
    return `${categoryLabel(word.category)} · ${word.fr || word.ru || word.en || ''}`;
  }

  jump(id: string): void {
    if (this.phase() === 'saving') {
      return;
    }
    const word = this.lexicon.byId(id);
    if (!word) {
      return;
    }
    this.abandonTake();
    if (this.category() !== 'all' && word.category !== this.category()) {
      this.category.set(word.category);
      writeCategory(word.category);
    }
    const next = this.queueIds().indexOf(id);
    if (next < 0) {
      return;
    }
    this.index.set(next);
    this.query.set('');
  }

  step(delta: number): void {
    const ids = this.queueIds();
    if (this.phase() === 'saving' || ids.length === 0) {
      return;
    }
    this.abandonTake();
    this.index.update((current) => (current + delta + ids.length) % ids.length);
  }

  skip(): void {
    if (this.phase() === 'saving' || this.phase() === 'recording' || !this.canSkip()) {
      return;
    }
    const ids = this.queueIds();
    const from = this.index();
    this.abandonTake();
    this.index.set(nextMissingIndex(ids, this.recorded(), from));
  }

  async toggleRecord(): Promise<void> {
    if (this.folder() !== 'ready' || this.phase() === 'saving' || this.phase() === 'review') {
      return;
    }
    if (this.phase() === 'recording') {
      this.stopRecorder();
      return;
    }
    await this.startRecord();
  }

  redo(): void {
    if (this.phase() === 'recording') {
      this.discardOnStop = true;
      this.stopRecorder();
      return;
    }
    if (this.phase() === 'review') {
      this.clearTake();
      this.phase.set('idle');
    }
  }

  replay(): void {
    const audio = this.preview;
    if (!audio) {
      return;
    }
    audio.currentTime = 0;
    void audio.play().catch(() => undefined);
  }

  async keep(): Promise<void> {
    const take = this.take;
    const directory = this.directory;
    const word = this.word();
    if (this.phase() !== 'review' || !take || !directory || !word) {
      return;
    }
    const from = this.index();
    this.phase.set('saving');
    this.error.set('');
    try {
      const recorded = new Set(this.recorded());
      recorded.add(word.id);
      const ids = manifestIds(this.lexicon.words, recorded);
      await this.storage.writeClip(directory, word.id, take, ids);
      this.recorded.set(recorded);
      this.pronunciation.replace(ids);
      this.clearTake();
      this.index.set(nextMissingIndex(this.queueIds(), recorded, from));
      this.phase.set('idle');
    } catch {
      this.phase.set('review');
      this.error.set('L’enregistrement n’a pas pu être écrit dans le dossier.');
    }
  }

  private async restore(): Promise<void> {
    try {
      const directory = await this.storage.storedDirectory();
      if (!directory) {
        this.folder.set('absent');
        return;
      }
      this.directory = directory;
      const state = await this.storage.permission(directory);
      if (state !== 'granted') {
        this.folder.set('locked');
        return;
      }
      await this.activate(directory);
    } catch {
      this.folder.set('absent');
    }
  }

  private async activate(directory: FileSystemDirectoryHandle): Promise<void> {
    const clips = await this.storage.clipIds(directory);
    const ids = manifestIds(this.lexicon.words, clips);
    const existing = await this.storage.readManifest(directory);
    if (!existing || !sameIds(existing, ids)) {
      await this.storage.writeManifest(directory, ids);
    }
    this.recorded.set(clips);
    this.pronunciation.replace(ids);
    this.directoryName.set(directory.name);
    this.index.set(firstMissingIndex(this.queueIds(), clips));
    this.folder.set('ready');
  }

  private async startRecord(): Promise<void> {
    this.error.set('');
    const type = clipType();
    if (!type) {
      this.error.set('Ce navigateur ne peut pas enregistrer en WebM. Ouvre le studio dans Chrome.');
      return;
    }
    try {
      this.stream ??= await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (error) {
      const denied =
        error instanceof DOMException && (error.name === 'NotAllowedError' || error.name === 'NotFoundError');
      this.error.set(denied ? 'Le micro n’est pas autorisé.' : 'Le micro est indisponible.');
      return;
    }
    this.clearTake();
    this.chunks = [];
    this.discardOnStop = false;
    const recorder = createRecorder(this.stream, type);
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        this.chunks.push(event.data);
      }
    };
    recorder.onerror = () => {
      this.stopTimer();
      this.phase.set('idle');
      this.error.set('L’enregistrement s’est interrompu.');
    };
    recorder.onstop = () => this.finishTake(recorder);
    this.recorder = recorder;
    recorder.start();
    this.phase.set('recording');
    this.startTimer();
  }

  private finishTake(recorder: MediaRecorder): void {
    this.stopTimer();
    const blob = new Blob(this.chunks, { type: recorder.mimeType || CLIP_TYPE });
    this.chunks = [];
    this.recorder = null;
    if (this.discardOnStop) {
      this.discardOnStop = false;
      this.phase.set('idle');
      return;
    }
    if (blob.size === 0) {
      this.phase.set('idle');
      this.error.set('La prise est vide.');
      return;
    }
    this.take = blob;
    this.phase.set('review');
    this.playPreview(blob);
  }

  private playPreview(blob: Blob): void {
    this.revokePreview();
    const url = URL.createObjectURL(blob);
    this.previewUrl = url;
    const audio = new Audio(url);
    this.preview = audio;
    void audio.play().catch(() => undefined);
  }

  private stopRecorder(): void {
    if (this.recorder && this.recorder.state !== 'inactive') {
      this.recorder.stop();
    }
  }

  private abandonTake(): void {
    if (this.phase() === 'recording') {
      this.discardOnStop = true;
      this.stopRecorder();
    }
    this.clearTake();
    if (this.phase() !== 'recording') {
      this.phase.set('idle');
    }
  }

  private clearTake(): void {
    this.take = null;
    this.preview?.pause();
    this.preview = null;
    this.revokePreview();
  }

  private revokePreview(): void {
    if (!this.previewUrl) {
      return;
    }
    URL.revokeObjectURL(this.previewUrl);
    this.previewUrl = null;
  }

  private startTimer(): void {
    this.startedAt = performance.now();
    this.elapsed.set(0);
    this.tick = window.setInterval(() => {
      this.elapsed.set(performance.now() - this.startedAt);
    }, 100);
  }

  private stopTimer(): void {
    window.clearInterval(this.tick);
  }
}

function readCategory(): MottCategoryId | 'all' {
  if (typeof sessionStorage === 'undefined') {
    return 'all';
  }
  try {
    const value = sessionStorage.getItem(CATEGORY_KEY);
    return isMottCategoryId(value) ? value : 'all';
  } catch {
    return 'all';
  }
}

function writeCategory(category: MottCategoryId | 'all'): void {
  if (typeof sessionStorage === 'undefined') {
    return;
  }
  try {
    sessionStorage.setItem(CATEGORY_KEY, category);
  } catch {
    // Private mode can refuse storage. The session still keeps the signal.
  }
}

function clipType(): string {
  if (typeof MediaRecorder === 'undefined') {
    return '';
  }
  if (MediaRecorder.isTypeSupported(CLIP_TYPE)) {
    return CLIP_TYPE;
  }
  if (MediaRecorder.isTypeSupported('audio/webm')) {
    return 'audio/webm';
  }
  return '';
}

function createRecorder(stream: MediaStream, type: string): MediaRecorder {
  try {
    return new MediaRecorder(stream, { mimeType: type, audioBitsPerSecond: 32_000 });
  } catch {
    return new MediaRecorder(stream, { mimeType: type });
  }
}
