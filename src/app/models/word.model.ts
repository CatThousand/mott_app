import type { MottCategoryId } from './category.model';
import type { MottLevel } from './level.model';

export interface Palette {
  bg: string;
  ink: string;
  muted: string;
  accent: string;
}

export interface MottWord {
  id: string;
  /** Chechen, standard Cyrillic. */
  ce: string;
  /** Reading aid. Not a second official spelling. */
  latin: string;
  pos: string;
  fr: string;
  /** Present when the source list has a Russian gloss. */
  ru?: string;
  en?: string;
  noteFr?: string;
  noteRu?: string;
  category: MottCategoryId;
  level: MottLevel;
  palette: number;
}
