export const MOTT_LEVELS = ['beginner', 'intermediate', 'advanced'] as const;

export type MottLevel = (typeof MOTT_LEVELS)[number];

export interface LevelOption {
  id: MottLevel;
  label: string;
  text: string;
}

export const LEVEL_OPTIONS: readonly LevelOption[] = [
  { id: 'beginner', label: 'Débutant', text: 'Je découvre le tchétchène.' },
  { id: 'intermediate', label: 'Intermédiaire', text: 'Je reconnais déjà quelques mots.' },
  { id: 'advanced', label: 'Avancé', text: 'Je lis et je parle.' },
];

export const LEVEL_RANK: Record<MottLevel, number> = {
  beginner: 0,
  intermediate: 1,
  advanced: 2,
};

export function isMottLevel(value: unknown): value is MottLevel {
  return typeof value === 'string' && (MOTT_LEVELS as readonly string[]).includes(value);
}

export function levelLabel(level: MottLevel): string {
  return LEVEL_OPTIONS.find((option) => option.id === level)?.label ?? level;
}
