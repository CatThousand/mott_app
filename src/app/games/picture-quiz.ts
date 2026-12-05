import { illustrationFor } from '../data/illustrations';
import { LEVEL_RANK, type MottLevel } from '../models/level.model';
import type { MottWord } from '../models/word.model';

export const PICTURE_ROUND_SIZE = 8;
export const PICTURE_CHOICE_COUNT = 4;

export interface PictureChoice {
  id: string;
  ce: string;
  latin: string;
}

export interface PictureQuestion {
  answerId: string;
  illustration: string;
  gloss: string;
  choices: readonly PictureChoice[];
}

/** Illustrated words the player can already meet at this level. */
export function picturePool(words: readonly MottWord[], level: MottLevel): MottWord[] {
  const max = LEVEL_RANK[level];
  return words.filter((word) => LEVEL_RANK[word.level] <= max && illustrationFor(word.id) !== null);
}

export function buildPictureRound(
  pool: readonly MottWord[],
  random: () => number = Math.random,
  length = PICTURE_ROUND_SIZE,
): PictureQuestion[] {
  if (pool.length < PICTURE_CHOICE_COUNT) {
    return [];
  }
  return shuffle(pool, random)
    .slice(0, Math.min(length, pool.length))
    .map((answer) => ({
      answerId: answer.id,
      illustration: illustrationOf(answer.id),
      gloss: answer.fr,
      choices: choicesFor(answer, pool, random),
    }));
}

/** Four choices. Same-theme words fill the slots before words from other themes. */
export function choicesFor(answer: MottWord, pool: readonly MottWord[], random: () => number): PictureChoice[] {
  const others = pool.filter((word) => word.id !== answer.id);
  const same = others.filter((word) => word.category === answer.category);
  const rest = others.filter((word) => word.category !== answer.category);
  const distractors = [...shuffle(same, random), ...shuffle(rest, random)].slice(0, PICTURE_CHOICE_COUNT - 1);
  return shuffle([answer, ...distractors], random).map((word) => ({
    id: word.id,
    ce: word.ce,
    latin: word.latin,
  }));
}

function illustrationOf(id: string): string {
  const src = illustrationFor(id);
  if (!src) {
    throw new Error(`Illustration manquante : ${id}`);
  }
  return src;
}

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const next = [...items];
  for (let index = next.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    const current = next[index];
    next[index] = next[swap];
    next[swap] = current;
  }
  return next;
}
