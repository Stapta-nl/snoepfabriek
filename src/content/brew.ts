import { POTION } from './labyrinth';

export type Ingredients = Record<string, { icon: string; color: string }>;
/** What can be brewed in one kettle. */
export interface BrewSet {
  ingredients: Ingredients;
  spells: string[];
  /** A name is one of the first and one of the last. */
  first: string[];
  last: string[];
  /** Ingredients before each spell. */
  perRound: number;
  /** What the suggested jar of each round practises. */
  practise: RegExp[];
  /** Last name that is always offered. */
  favourite?: string;
}

/** Everything that can go into a lemonade. Only letters from worlds 1 and 2. */
export const INGREDIENTS: Ingredients = {
  gras: { icon: '🌿', color: '#6fd04f' }, regen: { icon: '🌧️', color: '#6fb6f0' }, hagel: { icon: '🧊', color: '#cfe8ff' },
  gelei: { icon: '🍮', color: '#ff9d3d' }, hagelslag: { icon: '🍫', color: '#8a5230' }, kersen: { icon: '🍒', color: '#ff3d68' },
  ananas: { icon: '🍍', color: '#ffd23f' }, ijs: { icon: '🍦', color: '#fff0d8' }, kaas: { icon: '🧀', color: '#ffc02e' },
  ei: { icon: '🥚', color: '#ffe9b0' }, sla: { icon: '🥬', color: '#a5e07a' }, draden: { icon: '🧵', color: '#c78bff' },
};
export const SPELLS = ['hihi giegel', 'haha giegel', 'hihi haha', 'giegel hihi'];
/** A lemonade name is one of the first and one of the second. */
export const FIRST_NAMES = ['gekke', 'fijne', 'rare', 'snelle', 'jarige'];
export const LAST_NAMES = ['kikker', 'draken', 'helden', 'reiger', 'giraffen'];

export const LEMONADE: BrewSet = { ingredients: INGREDIENTS, spells: SPELLS, first: FIRST_NAMES, last: LAST_NAMES, perRound: 2, practise: [/[gh]/, /[gh]/, /[gh]/] };
/** For drawing bottles, whatever they were brewed from. */
export const EVERYTHING: Ingredients = { ...INGREDIENTS, ...POTION.ingredients };
