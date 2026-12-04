import { firstMissingIndex, manifestIds, nextMissingIndex, parseManifest, sameIds } from './studio-queue';

const ids = ['a', 'b', 'c', 'd'];

describe('studio queue', () => {
  it('starts on the first word that has no clip', () => {
    expect(firstMissingIndex(ids, new Set(['a', 'b']))).toBe(2);
    expect(firstMissingIndex(ids, new Set(ids))).toBe(0);
  });

  it('walks forward to the next missing word and wraps', () => {
    const recorded = new Set(['b', 'c']);
    expect(nextMissingIndex(ids, recorded, 0)).toBe(3);
    expect(nextMissingIndex(ids, recorded, 3)).toBe(0);
  });

  it('stays on the current word once every clip exists', () => {
    expect(nextMissingIndex(ids, new Set(ids), 2)).toBe(2);
  });

  it('stays put when the current word is the only one left to record', () => {
    expect(nextMissingIndex(ids, new Set(['a', 'b', 'c']), 3)).toBe(3);
  });

  it('lists recorded ids in lexicon order', () => {
    const words = ids.map((id) => ({ id }));
    expect(manifestIds(words, new Set(['d', 'a']))).toEqual(['a', 'd']);
  });

  it('reads a manifest and ignores a broken one', () => {
    expect(parseManifest({ ids: ['korta', 4, ''] })).toEqual(['korta']);
    expect(parseManifest(null)).toEqual([]);
    expect(parseManifest({ ids: 'korta' })).toEqual([]);
  });

  it('compares id lists in order', () => {
    expect(sameIds(['a', 'b'], ['a', 'b'])).toBe(true);
    expect(sameIds(['a', 'b'], ['b', 'a'])).toBe(false);
  });
});
