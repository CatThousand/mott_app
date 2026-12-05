import { ILLUSTRATIONS, illustrationFor } from './illustrations';

describe('illustrationFor', () => {
  it('points a matched word at its picture-dictionary image', () => {
    expect(illustrationFor('tsitsig')).toBe('assets/pictures/animals/cat.webp');
    expect(illustrationFor('jazh')).toBe('assets/pictures/fruits-vegetables/apple.webp');
  });

  it('keeps the emoji when the picture dictionary has no image', () => {
    expect(illustrationFor('barkalla')).toBe('assets/illustrations/barkalla.svg');
    expect(illustrationFor('tskha')).toBe('assets/illustrations/tskha.svg');
  });

  it('stays empty when there is no reliable picture', () => {
    expect(illustrationFor('marshalla-du-khoga')).toBeNull();
    expect(illustrationFor('neq')).toBeNull();
    expect(illustrationFor('lx-1')).toBeNull();
  });

  it('keeps a source name for every picture', () => {
    for (const name of Object.values(ILLUSTRATIONS)) {
      expect(name).toMatch(/^[a-z0-9-]+$/);
    }
  });
});
