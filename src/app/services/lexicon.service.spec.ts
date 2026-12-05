import { WORDS } from '../data/words';
import { MOTT_CATEGORIES } from '../models/category.model';
import { LEVEL_RANK } from '../models/level.model';

import { LexiconService, wordIndexForDate } from './lexicon.service';

describe('wordIndexForDate', () => {
  it('starts the cycle on 1 January 2026', () => {
    expect(wordIndexForDate(new Date(2026, 0, 1), 10)).toBe(0);
  });

  it('advances one word per day', () => {
    expect(wordIndexForDate(new Date(2026, 0, 2), 10)).toBe(1);
  });

  it('wraps the day before the epoch', () => {
    expect(wordIndexForDate(new Date(2025, 11, 31), 10)).toBe(9);
  });
});

describe('WORDS', () => {
  const lexicon = new LexiconService();

  it('loads the learning vocabulary once, with a gloss and a reading', () => {
    const ids = new Set(lexicon.words.map((word) => word.id));
    expect(ids.size).toBe(lexicon.words.length);
    expect(WORDS.length).toBe(947);
    expect(lexicon.words).toBe(WORDS);

    for (const word of lexicon.words) {
      expect(word.ce.trim().length, word.id).toBeGreaterThan(0);
      expect(word.latin.trim().length, word.id).toBeGreaterThan(0);
      expect(word.fr.trim().length, word.id).toBeGreaterThan(0);
    }
  });

  it('keeps every theme, and a beginner word in every theme except culture', () => {
    for (const category of MOTT_CATEGORIES) {
      expect(WORDS.some((word) => word.category === category.id)).toBe(true);
      if (category.id === 'culture') {
        expect(WORDS.some((word) => word.category === category.id && word.level === 'beginner')).toBe(false);
        continue;
      }
      expect(WORDS.some((word) => word.category === category.id && word.level === 'beginner')).toBe(true);
    }
  });

  it('builds the daily deck up to the chosen level', () => {
    const beginner = lexicon.deck('beginner');
    expect(beginner.length).toBeGreaterThan(20);
    expect(beginner.every((word) => word.level === 'beginner')).toBe(true);

    const intermediate = lexicon.deck('intermediate');
    expect(intermediate.length).toBeGreaterThan(beginner.length);
    expect(intermediate.every((word) => LEVEL_RANK[word.level] <= LEVEL_RANK.intermediate)).toBe(true);

    const advanced = lexicon.deck('advanced');
    expect(advanced.length).toBe(WORDS.length);
    expect(advanced.every((word) => LEVEL_RANK[word.level] <= LEVEL_RANK.advanced)).toBe(true);
  });
});
