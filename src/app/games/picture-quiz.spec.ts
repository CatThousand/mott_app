import { illustrationFor } from '../data/illustrations';
import { WORDS } from '../data/words';

import { buildPictureRound, choicesFor, PICTURE_CHOICE_COUNT, PICTURE_ROUND_SIZE, picturePool } from './picture-quiz';

describe('picturePool', () => {
  it('keeps illustrated words up to the chosen level', () => {
    const beginner = picturePool(WORDS, 'beginner');
    const advanced = picturePool(WORDS, 'advanced');

    expect(beginner.length).toBeGreaterThanOrEqual(PICTURE_CHOICE_COUNT);
    expect(advanced.length).toBeGreaterThan(beginner.length);
    for (const word of beginner) {
      expect(word.level).toBe('beginner');
      expect(illustrationFor(word.id)).toBeTruthy();
    }
  });
});

describe('buildPictureRound', () => {
  const pool = picturePool(WORDS, 'beginner');

  it('asks eight questions with four distinct choices, including the answer', () => {
    const round = buildPictureRound(pool, () => 0.42);

    expect(round).toHaveLength(PICTURE_ROUND_SIZE);
    const answers = new Set(round.map((question) => question.answerId));
    expect(answers.size).toBe(PICTURE_ROUND_SIZE);

    for (const question of round) {
      expect(question.illustration).toBe(illustrationFor(question.answerId));
      expect(question.gloss.trim().length).toBeGreaterThan(0);
      expect(question.choices).toHaveLength(PICTURE_CHOICE_COUNT);
      expect(new Set(question.choices.map((choice) => choice.id)).size).toBe(PICTURE_CHOICE_COUNT);
      expect(question.choices.some((choice) => choice.id === question.answerId)).toBe(true);
      for (const choice of question.choices) {
        expect(choice.ce.trim().length).toBeGreaterThan(0);
        expect(choice.latin.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('returns nothing when fewer than four pictures are available', () => {
    expect(buildPictureRound(pool.slice(0, 3), () => 0.2)).toEqual([]);
  });
});

describe('choicesFor', () => {
  it('fills the wrong answers from the same theme first', () => {
    const animals = picturePool(WORDS, 'advanced').filter((word) => word.category === 'animaux');
    const fruits = picturePool(WORDS, 'advanced').filter((word) => word.category === 'fruits');
    const answer = animals[0];
    const pool = [answer, ...animals.slice(1, 3), ...fruits];

    const choices = choicesFor(answer, pool, () => 0);
    const distractors = choices.filter((choice) => choice.id !== answer.id);
    const animalIds = new Set(animals.map((word) => word.id));

    expect(distractors).toHaveLength(PICTURE_CHOICE_COUNT - 1);
    expect(distractors.filter((choice) => animalIds.has(choice.id))).toHaveLength(2);
  });
});
