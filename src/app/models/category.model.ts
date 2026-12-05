export const MOTT_CATEGORIES = [
  { id: 'salutations', label: 'Salutations', cover: 'barkalla' },
  { id: 'famille', label: 'Famille', cover: 'dozal' },
  { id: 'corps', label: 'Corps', cover: 'kug' },
  { id: 'nourriture', label: 'Cuisine', cover: 'bepig' },
  { id: 'boissons', label: 'Boissons', cover: 'chay' },
  { id: 'fruits', label: 'Fruits', cover: 'jazh' },
  { id: 'legumes', label: 'Légumes', cover: 'pomidor' },
  { id: 'animaux', label: 'Animaux', cover: 'tsitsig' },
  { id: 'couleurs', label: 'Couleurs', cover: 'tsjen', tiles: ['tsjen', 'jarzha', 'kjayn', 'batstsara'] },
  { id: 'nombres', label: 'Nombres', cover: 'tskha' },
  { id: 'temps', label: 'Temps', cover: 'de' },
  { id: 'meteo', label: 'Météo', cover: 'malkh' },
  { id: 'nature', label: 'Nature', cover: 'lam' },
  { id: 'maison', label: 'Maison', cover: 'tsja' },
  { id: 'objets', label: 'Objets', cover: 'zhayna' },
  { id: 'vetements', label: 'Vêtements', cover: 'koch' },
  { id: 'metiers', label: 'Métiers', cover: 'bolkh' },
  { id: 'ville', label: 'Ville', cover: 'gjishlo' },
  { id: 'transport', label: 'Transports', cover: 'mashen' },
  { id: 'ecole', label: 'École', cover: 'shkola' },
  { id: 'loisirs', label: 'Loisirs', cover: 'gitara' },
  { id: 'culture', label: 'Culture', cover: '' },
  { id: 'emotions', label: 'Émotions', cover: 'bezam' },
  { id: 'verbes', label: 'Verbes', cover: 'daa' },
  { id: 'adjectifs', label: 'Adjectifs', cover: 'dika' },
  { id: 'mots_utiles', label: 'Mots utiles', cover: '' },
] as const;

export type MottCategoryId = (typeof MOTT_CATEGORIES)[number]['id'];

const CATEGORY_IDS: ReadonlySet<string> = new Set(MOTT_CATEGORIES.map((category) => category.id));

export function isMottCategoryId(value: unknown): value is MottCategoryId {
  return typeof value === 'string' && CATEGORY_IDS.has(value);
}

export function categoryLabel(id: MottCategoryId): string {
  return MOTT_CATEGORIES.find((category) => category.id === id)?.label ?? id;
}
