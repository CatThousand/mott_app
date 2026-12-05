import { isMottCategoryId, MOTT_CATEGORIES, type MottCategoryId } from '../models/category.model';
import type { MottLevel } from '../models/level.model';
import type { MottWord } from '../models/word.model';

import vocabulary from './vocabulaire.json';

/**
 * Learning lexicon from vocabulaire.json (CC BY-SA 4.0).
 * Difficulty 1–3 becomes beginner, intermediate, advanced.
 * Within a level, themes are interleaved so the daily deck does not stay inside one theme.
 * `latin` is the file’s reading id, with hyphens turned back into spaces.
 */

const LEVELS = ['beginner', 'intermediate', 'advanced'] as const;

interface SourceWord {
  id: string;
  ce: string;
  fr: string;
  en?: string;
  ru?: string;
  category: string;
  part_of_speech: string;
  difficulty: number;
}

function levelFor(difficulty: number): MottLevel {
  const level = LEVELS[difficulty - 1];
  if (!level) {
    throw new Error(`Difficulté inconnue : ${difficulty}`);
  }
  return level;
}

function readingOf(id: string): string {
  return id.replace(/-\d+$/u, '').replaceAll('-', ' ');
}

function toWord(source: SourceWord, palette: number): MottWord {
  if (!isMottCategoryId(source.category)) {
    throw new Error(`Catégorie inconnue : ${source.category}`);
  }
  return {
    id: source.id,
    ce: source.ce,
    latin: readingOf(source.id),
    pos: source.part_of_speech,
    fr: source.fr,
    level: levelFor(source.difficulty),
    category: source.category,
    palette,
    ...(source.en ? { en: source.en } : {}),
    ...(source.ru ? { ru: source.ru } : {}),
  };
}

function interleaved(words: readonly SourceWord[]): MottWord[] {
  const order: readonly MottCategoryId[] = MOTT_CATEGORIES.map((category) => category.id);
  const buckets = new Map<string, SourceWord[]>();
  for (const word of words) {
    const key = `${word.difficulty}:${word.category}`;
    const column = buckets.get(key) ?? [];
    column.push(word);
    buckets.set(key, column);
  }

  const mixed: SourceWord[] = [];
  for (const difficulty of [1, 2, 3]) {
    const columns = order.map((id) => buckets.get(`${difficulty}:${id}`) ?? []);
    const height = Math.max(0, ...columns.map((column) => column.length));
    for (let row = 0; row < height; row += 1) {
      for (const column of columns) {
        const word = column[row];
        if (word) {
          mixed.push(word);
        }
      }
    }
  }
  return mixed.map((word, index) => toWord(word, index % 8));
}

export const WORDS: readonly MottWord[] = interleaved(vocabulary.words);
