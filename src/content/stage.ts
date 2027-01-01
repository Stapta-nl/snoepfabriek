import type { Actor, Backdrop, Beat } from './story';

export type GameKind = 'splash' | 'hap' | 'kart' | 'door' | 'boss' | 'sprong' | 'koor' | 'bellen' | 'brouw' | 'lantaarn' | 'wie' | 'trein' | 'bonbon' | 'theater' | 'tweeling' | 'sterren' | 'pluis' | 'bord' | 'stapel' | 'doolhof' | 'sluip' | 'recept';
/** spit: hop to another place. roll and wave: jump over it. swoop: duck. breath: nowhere to go, so type a sentence as a shield. bolt: float up, then choose where to land. */
export type Attack = 'spit' | 'roll' | 'wave' | 'swoop' | 'breath' | 'bolt';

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
    who: 'kolos' | 'gorgel' | 'draak' | 'bui' | 'vlek' | 'slurper';
    health: number;
    /** Attacks per phase; the boss goes to the next phase as its health drops. */
    phases: Attack[][];
    /** What to type while the boss is dizzy. */
    burst: string[];
    /** Short sentences against `breath`. */
    shields?: string[];
    /** Who comes to help after a sentence. */
    helpers?: Record<string, Actor>;
  };
  /** Words with a capital. */
  names?: string[];
  /** Capitals are typed with Shift here. */
  capitals?: boolean;
  /** What the train calls after a passenger gets on, instead of `tuut`. */
  horn?: string;
  /** Friends to find in the dark and call by their name. */
  friends?: { who: Actor; name: string }[];
  /** Whole sentences on stage, typed with capital and full stop, for somebody who has to laugh. */
  audience?: Actor;
  /** A friend has a wish for the recipe. */
  wish?: boolean;
  /** Where the end of the story takes place, when that is somewhere else. */
  outroScene?: Backdrop;
  /** How many sweets to eat, or letters to race. */
  target?: number;
  /** Whole sentences, to sneak with. */
  sentences?: string[];
  /** The kettle brews a potion instead of lemonade. */
  potion?: boolean;
  /** Twins are jars, and each pair gets a label. */
  labels?: boolean;
  /** Things to find with the lantern. */
  pieces?: string[];
  clue?: string;
  password?: string;
  /** Riddle about the password, when the door is played again with another word. */
  riddle?: string;
  /** Clues that belong to the riddle. */
  clues?: string[];
  /** Extra hint after each wrong guess, from vague to clear. */
  nuggets?: string[];
  /** Position on the map, in percent. */
  at: [number, number];
}

export interface Clue { icon: string; title: string; text: string }
