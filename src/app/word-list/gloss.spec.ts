import { glossFor, glossLanguage, posMark } from './gloss';

const word = { fr: 'eau', ru: 'вода' };

describe('glossLanguage', () => {
  it('uses French only when the device language is French', () => {
    expect(glossLanguage('fr')).toBe('fr');
    expect(glossLanguage('fr-FR')).toBe('fr');
    expect(glossLanguage('FR-ca')).toBe('fr');
  });

  it('defaults to Russian for every other device language', () => {
    expect(glossLanguage('ru')).toBe('ru');
    expect(glossLanguage('ru-RU')).toBe('ru');
    expect(glossLanguage('en-US')).toBe('ru');
    expect(glossLanguage(undefined)).toBe('ru');
    expect(glossLanguage('')).toBe('ru');
  });
});

describe('glossFor', () => {
  it('shows the French gloss on a French device', () => {
    expect(glossFor(word, 'fr-FR')).toBe('eau');
  });

  it('shows the Russian gloss by default', () => {
    expect(glossFor(word, 'ru-RU')).toBe('вода');
    expect(glossFor(word, 'en-GB')).toBe('вода');
  });

  it('falls back to Russian when the French gloss is empty', () => {
    expect(glossFor({ fr: '  ', ru: 'вода' }, 'fr-FR')).toBe('вода');
  });

  it('uses English when Russian is missing', () => {
    expect(glossFor({ fr: 'eau', en: 'water' }, 'en-GB')).toBe('water');
    expect(glossFor({ fr: '  ', en: 'water' }, 'fr-FR')).toBe('water');
  });
});

describe('posMark', () => {
  it('marks noun, verb, and adjective', () => {
    expect(posMark('nom')).toBe('(n.)');
    expect(posMark('verbe')).toBe('(v.)');
    expect(posMark('adjectif')).toBe('(adj.)');
  });

  it('leaves an unknown part of speech unmarked', () => {
    expect(posMark('adverbe')).toBe('');
  });
});
