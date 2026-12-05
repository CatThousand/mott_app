import { WORDS } from '../data/words';

import { ipaFor } from './ipa';

describe('ipaFor', () => {
  it('reads a Chechen spelling as broad IPA', () => {
    expect(ipaFor('неӀ')).toBe('neʕ');
    expect(ipaFor('корта')).toBe('korta');
    expect(ipaFor('бӀаьрг')).toBe('bʕærg');
    expect(ipaFor('цӀа')).toBe('tsʼa');
    expect(ipaFor('догӀа')).toBe('doɣa');
    expect(ipaFor('хьун')).toBe('ħun');
    expect(ipaFor('цхьаъ')).toBe('tsħaʔ');
    expect(ipaFor('мотт')).toBe('motː');
    expect(ipaFor('Нохчийчоь')).toBe('noxtʃijtʃø');
    expect(ipaFor('нохчийн мотт')).toBe('noxtʃijn motː');
    expect(ipaFor('айххьа')).toBe('ajħːa');
  });

  it('leaves no Cyrillic in the lexicon', () => {
    for (const word of WORDS) {
      expect(ipaFor(word.ce), word.ce).not.toMatch(/[\u0400-\u04FF]/);
    }
  });
});
