/**
 * Mini-games on the Jeux tab.
 * To add one: an entry here, and a child route under `jeux` in tabs.routes.ts.
 */
export interface MottGame {
  id: string;
  title: string;
  text: string;
  /** Child of /tabs/jeux. */
  path: string;
  /** Word ids whose pictures introduce the game. */
  covers: readonly string[];
}

export const MOTT_GAMES: readonly MottGame[] = [
  {
    id: 'picture',
    title: 'Images',
    text: 'Une image, quatre mots. Lequel est le bon ?',
    path: 'picture',
    covers: ['tsitsig', 'jazh', 'malkh', 'tsja'],
  },
];
