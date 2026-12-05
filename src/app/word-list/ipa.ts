/**
 * Broad IPA for a Chechen Cyrillic spelling: one phoneme per letter.
 * Vowel length and the allophones of е and о are left unmarked.
 */
const DIGRAPHS: Readonly<Record<string, string>> = {
  аь: 'æ',
  оь: 'ø',
  уь: 'y',
  яь: 'jæ',
  юь: 'jy',
  ёь: 'jø',
  гӀ: 'ɣ',
  хӀ: 'h',
  хь: 'ħ',
  кх: 'q',
  къ: 'qʼ',
  кӀ: 'kʼ',
  пӀ: 'pʼ',
  тӀ: 'tʼ',
  цӀ: 'tsʼ',
  чӀ: 'tʃʼ',
  дж: 'dʒ',
  дз: 'dz',
};

const LETTERS: Readonly<Record<string, string>> = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  д: 'd',
  е: 'e',
  ё: 'jo',
  ж: 'ʒ',
  з: 'z',
  и: 'i',
  й: 'j',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'x',
  ц: 'ts',
  ч: 'tʃ',
  ш: 'ʃ',
  щ: 'ʃtʃ',
  ъ: 'ʔ',
  ы: 'i',
  ь: '',
  э: 'e',
  ю: 'ju',
  я: 'ja',
  Ӏ: 'ʕ',
};

export function ipaFor(spelling: string): string {
  const chars = spelling.toLowerCase().replace(/ӏ/g, 'Ӏ');
  let ipa = '';
  let index = 0;

  while (index < chars.length) {
    const char = chars[index];
    if (char === ' ' || char === '-' || char === '\u00a0') {
      ipa += char === '\u00a0' ? ' ' : char;
      index += 1;
      continue;
    }

    const pair = chars.slice(index, index + 2);
    const digraph = DIGRAPHS[pair];
    if (!digraph && chars[index + 1] === char) {
      const longDigraph = DIGRAPHS[chars.slice(index + 1, index + 3)];
      if (longDigraph) {
        ipa += `${longDigraph}ː`;
        index += 3;
        continue;
      }
    }

    const known = digraph !== undefined || Object.hasOwn(LETTERS, char);
    const phoneme = digraph ?? LETTERS[char];
    const size = digraph ? 2 : 1;
    if (!known) {
      ipa += char;
      index += 1;
      continue;
    }
    if (!phoneme) {
      index += size;
      continue;
    }

    const grapheme = chars.slice(index, index + size);
    const doubled = chars.slice(index + size, index + size * 2) === grapheme;
    ipa += doubled ? `${phoneme}ː` : phoneme;
    index += doubled ? size * 2 : size;
  }

  return ipa;
}
