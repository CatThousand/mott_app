import type { Palette } from '../models/word.model';

export const PALETTES: readonly Palette[] = [
  { bg: '#1E3A34', ink: '#F6F1E8', muted: '#D2DDD6', accent: '#E4C27A' },
  { bg: '#8C3B24', ink: '#F8F1E8', muted: '#F3D5C8', accent: '#F6D7A4' },
  { bg: '#1C2B4A', ink: '#F4F1EA', muted: '#D5DCEA', accent: '#E7B98A' },
  { bg: '#4C2E3A', ink: '#F7F1EA', muted: '#E7D5DC', accent: '#F0D2A6' },
  { bg: '#3E4A2A', ink: '#F5F2E8', muted: '#DCE3CC', accent: '#F0D48A' },
  { bg: '#2C2825', ink: '#F6F1E8', muted: '#D9D1C6', accent: '#E0A15A' },
  { bg: '#1A4650', ink: '#F3F6F4', muted: '#D2E3E4', accent: '#F0C98A' },
  { bg: '#6E3A2F', ink: '#F8F2EA', muted: '#F0D8CC', accent: '#F3D7A1' },
];

export function paletteAt(index: number): Palette {
  const safe = ((index % PALETTES.length) + PALETTES.length) % PALETTES.length;
  return PALETTES[safe];
}
