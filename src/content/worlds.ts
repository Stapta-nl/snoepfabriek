import type { Clue, GameKind, Stage } from './stage';
import { t } from './nl';
import { CLUES1, WORLD1 } from './world1';
import { CLUES2, WORLD2 } from './world2';
import { CLUES3, WORLD3 } from './world3';
import { CLUES4, WORLD4 } from './world4';
import { CLUES5, WORLD5 } from './world5';
import { CLUES6, WORLD6 } from './world6';
import type { Backdrop } from './story';

/** `map`: the picture behind the rooms; the factory has its own. */
export interface World { name: string; keys: string; stages: Stage[]; map?: Backdrop }

/** All worlds in order. Without rooms they are shown as still being built; the letters are the teaching plan. */
export const WORLDS: World[] = [
  { name: 'De Donkere Fabriek', keys: 'asdfjkl', stages: WORLD1 },
  { name: 'Het Limonademoeras', keys: 'enirgh', stages: WORLD2, map: 'moeras' },
  { name: 'De Chocoladevulkaan', keys: 'tuowm', stages: WORLD3, map: 'vulkaan' },
  { name: 'De Suikerspinwolken', keys: 'bvpcz', stages: WORLD4, map: 'wolken' },
  { name: 'Het Droplabyrint', keys: 'qxy,.', stages: WORLD5, map: 'labyrint' },
  { name: 'De Toren van Smaken', keys: '‹›', stages: WORLD6, map: 'toren' },
];
export const STAGES: Stage[] = WORLDS.flatMap((w) => w.stages);
export const CLUES: Record<string, Clue> = { ...CLUES1, ...CLUES2, ...CLUES3, ...CLUES4, ...CLUES5, ...CLUES6 };

export const worldOf = (stage: Stage): number => WORLDS.findIndex((w) => w.stages.includes(stage));

/** All letters taught up to and including a room. */
export function knownKeys(stageId: string): string {
  const last = STAGES.findIndex((x) => x.id === stageId);
  return STAGES.slice(0, last + 1).map((x) => x.newKeys).join('');
}

/** Games in the Speelhal and the room that opens each. Some new ones open right after world 1. */
export const ARCADE: { game: GameKind; room: string }[] = [
  { game: 'splash', room: 'w1-hal' }, { game: 'hap', room: 'w1-zuig' }, { game: 'kart', room: 'w1-race' }, { game: 'door', room: 'w1-deur' }, { game: 'boss', room: 'w1-baas' },
  { game: 'sprong', room: 'w1-baas' }, { game: 'koor', room: 'w1-baas' }, { game: 'lantaarn', room: 'w1-baas' }, { game: 'tweeling', room: 'w1-baas' }, { game: 'bord', room: 'w1-baas' }, { game: 'stapel', room: 'w1-baas' },
  { game: 'bellen', room: 'w2-bellen' }, { game: 'brouw', room: 'w2-brouw' }, { game: 'wie', room: 'w2-reiger' },
  { game: 'trein', room: 'w3-trein' }, { game: 'bonbon', room: 'w3-bonbon' }, { game: 'theater', room: 'w3-theater' },
  { game: 'sterren', room: 'w4-sterren' }, { game: 'pluis', room: 'w4-pluis' },
  { game: 'doolhof', room: 'w5-doolhof' }, { game: 'sluip', room: 'w5-sluip' },
  { game: 'recept', room: 'w6-recept' },
];
/** Games that are played differently in the Speelhal than in the story, or have no room there. */
const ARCADE_ONLY: Stage[] = [
  { id: 'tweeling', game: 'tweeling', title: '', goal: t.twinGoal, newKeys: '', words: [], scene: 'machine', intro: [], outro: [], at: [0, 0] },
  { id: 'recept', game: 'recept', title: '', goal: t.wishGoal, newKeys: '', words: [], wish: true, capitals: true, scene: 'torenkamer', intro: [], outro: [], at: [0, 0] },
];
export const arcadeSource = (game: GameKind): Stage => [...ARCADE_ONLY, ...STAGES].find((x) => x.game === game)!;

const ARCADE_LENGTH: Partial<Record<GameKind, number>> = { splash: 2, hap: 4, bellen: 6, trein: 7, tweeling: 5, bord: 7, stapel: 8, doolhof: 8 };
/** World 1 has too few letters for many short words, so loose pairs help out. */
const FEW_LETTERS = 7;

/** A free-play room: everything that can be typed with the letters known so far. */
export function arcadeStage(game: GameKind, title: string, reached: Stage[]): Stage {
  // A comma or a whole sentence belongs to the game that was made for it.
  const letters = [...new Set(reached.map((x) => x.newKeys).join(''))].filter((c) => /[a-z]/.test(c));
  const pairs = letters.length > FEW_LETTERS ? [] : letters.flatMap((a) => letters.filter((b) => b !== a).map((b) => a + b));
  const loose = game === 'splash' || game === 'hap' ? [...letters, ...pairs] : [];
  const real = reached.flatMap((x) => x.words).filter((w) => /^[a-z]{2,}$/.test(w) && (/[aeiou]/.test(w) || game === 'splash' || game === 'hap' || game === 'kart'));
  const words = [...new Set([...loose, ...real])].filter((w) => w.length <= (ARCADE_LENGTH[game] ?? 99));
  // Bosses take turns once there are more of them.
  const rooms = ARCADE_ONLY.some((x) => x.game === game) ? [] : reached.filter((x) => x.game === game);
  const source = rooms[Math.floor(Math.random() * rooms.length)] ?? arcadeSource(game);
  return { ...source, id: `arcade-${game}`, title, newKeys: '', words, intro: [], outro: [], clue: undefined, pieces: undefined };
}
