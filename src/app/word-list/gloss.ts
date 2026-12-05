import type { MottWord } from '../models/word.model';

export type GlossLanguage = 'fr' | 'ru';

/** French when the device language is French. Russian for every other language. */
export function glossLanguage(locale: string | undefined): GlossLanguage {
  return (locale ?? '').toLowerCase().startsWith('fr') ? 'fr' : 'ru';
}

export function glossFor(
  word: Pick<MottWord, 'fr'> & Partial<Pick<MottWord, 'ru' | 'en'>>,
  locale: string | undefined,
): string {
  if (glossLanguage(locale) === 'fr' && word.fr.trim()) {
    return word.fr;
  }
  const russian = word.ru?.trim();
  if (russian) {
    return russian;
  }
  const english = word.en?.trim();
  if (english) {
    return english;
  }
  return word.fr.trim();
}

export function deviceLocale(): string | undefined {
  return typeof navigator === 'undefined' ? undefined : navigator.language;
}

/** Short mark shown before a gloss: (n.) noun, (v.) verb, (adj.) adjective. */
export function posMark(pos: string): string {
  if (pos === 'nom') {
    return '(n.)';
  }
  if (pos === 'verbe') {
    return '(v.)';
  }
  if (pos === 'adjectif') {
    return '(adj.)';
  }
  return '';
}
