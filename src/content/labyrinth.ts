import type { BrewSet } from './brew';

/** Everything the games of world 5 put on screen. Only letters taught up to the room of each game. */

/** The potion that loosens everything. Two Qs in every spell; not more, because that is the left little finger. */
export const POTION: BrewSet = {
  ingredients: {
    quinoa: { icon: '🌾', color: '#e8c15a' }, quizboek: { icon: '📗', color: '#4fc26a' },
    yoghurt: { icon: '🥛', color: '#fff0d8' }, pixels: { icon: '👾', color: '#a77bff' }, xylofoon: { icon: '🎹', color: '#4aa8ff' }, yetihaar: { icon: '❄️', color: '#bfeaff' }, babysok: { icon: '🧦', color: '#ff8fb3' },
    inkt: { icon: '🐙', color: '#6a5bd0' }, zeep: { icon: '🧼', color: '#8fe0e8' }, spook: { icon: '👻', color: '#e6dcff' }, bliksem: { icon: '⚡', color: '#ffd23f' }, maan: { icon: '🌙', color: '#ffe27a' },
  },
  spells: ['quix quox', 'quokkie quix', 'quibbel quox', 'quix quibbel'],
  first: ['luxe', 'gekke', 'fijne', 'dolle'],
  last: ['quokkasap', 'yetithee', 'boxerpap', 'heksensoep'],
  perRound: 1,
  /** First a Q, then X and Y. */
  practise: [/q/, /[xy]/, /[xy]/],
  favourite: 'quokkasap',
};

/** Jars without a taste: find two of the same, then write the label. */
export const JARS = [
  { icon: '🍯', label: 'zoet, honing.', color: '#ffc02e' },
  { icon: '🍋', label: 'zuur, citroen.', color: '#ffe93f' },
  { icon: '🌶️', label: 'heet, peper.', color: '#ff5f4a' },
];

/**
 * To tiptoe on. Never a comma before an I, or a full stop after an O: that is one finger jumping two rows.
 * Commas and full stops are only used here, on the jars and against the mist.
 */
export const TIPTOE = [
  'stil, poes slaapt.', 'zacht, nog een stap.', 'kijk, haar oor, buk.', 'wacht, ze droomt.', 'daar, een kast, erin.',
  'kom, loop heel stil.', 'rustig, bijna, stop.', 'sst, geen gekraak.', 'links, dan omhoog.', 'adem in, en weer uit.',
];

type Way = 'right' | 'left' | 'up' | 'down';
/** What is at the end of a side corridor. Nobody is ever punished for looking. */
export interface Crossing { at: [column: number, row: number]; way: Way; sides: { way: Way; find: string }[] }
export const SWEET = '🍭';
/** The maze, in the order of the shortest way. */
export const MAZE: Crossing[] = [
  { at: [0, 0], way: 'right', sides: [{ way: 'down', find: SWEET }] },
  { at: [1, 0], way: 'down', sides: [{ way: 'up', find: SWEET }, { way: 'right', find: '👻' }] },
  { at: [1, 1], way: 'right', sides: [{ way: 'down', find: '🧦' }] },
  { at: [2, 1], way: 'up', sides: [{ way: 'right', find: SWEET }] },
  { at: [2, 0], way: 'right', sides: [{ way: 'up', find: '🎺' }] },
  { at: [3, 0], way: 'up', sides: [{ way: 'right', find: SWEET }, { way: 'down', find: '🦇' }] },
  { at: [3, -1], way: 'right', sides: [{ way: 'left', find: '🎩' }] },
  { at: [4, -1], way: 'right', sides: [{ way: 'down', find: '🕷️' }] },
];
export const STEPS: Record<Way, [dx: number, dy: number]> = { right: [1, 0], left: [-1, 0], up: [0, -1], down: [0, 1] };
