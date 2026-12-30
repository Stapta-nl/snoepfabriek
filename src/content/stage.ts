import type { Backdrop, Beat } from './story';

export type GameKind = 'splash' | 'hap' | 'kart' | 'door' | 'boss' | 'sprong' | 'koor' | 'bellen' | 'brouw' | 'lantaarn' | 'wie';
/** spit: hop to another place. roll and wave: jump over it. */
export type Attack = 'spit' | 'roll' | 'wave';

export interface Stage {
  id: string;
  game: GameKind;
  title: string;
  goal: string;
  /** Letters introduced here; they are practised before the game starts. */
  newKeys: string;
  /** Only letters introduced up to and including this stage (checked by a test). */
  words: string[];
  scene: Backdrop;
  intro: Beat[];
  outro: Beat[];
  boss?: {
    who: 'kolos' | 'gorgel';
    health: number;
    /** Attacks per phase; the boss goes to the next phase as its health drops. */
    phases: Attack[][];
    /** What to type while the boss is dizzy. */
    burst: string[];
  };
  /** Things to find with the lantern. */
  pieces?: string[];
  clue?: string;
  password?: string;
  /** Clues that belong to the riddle. */
  clues?: string[];
  /** Extra hint after each wrong guess, from vague to clear. */
  nuggets?: string[];
  /** Position on the map, in percent. */
  at: [number, number];
}

export interface Clue { icon: string; title: string; text: string }
