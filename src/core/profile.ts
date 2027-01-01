import { CHARACTER_OPTIONS, DEFAULT_CHARACTER, type Character } from '../content/character';
import { parseDaily, type Daily } from './daily';
import { openParts, parseSeen, partId } from './parts';
import { ATTEMPTS_KEPT, masters, type Attempts, type KeyStats } from './typing';

export type FixedTempo = 'rustig' | 'stoer' | 'turbo';
/** "auto" follows the child, see pace.ts. */
export type Tempo = 'auto' | FixedTempo;
export const TEMPO: Record<FixedTempo, number> = { rustig: 0.6, stoer: 1, turbo: 1.6 };

export interface Brew { name: string; parts: string[] }
export const BREWS_KEPT = 60;

/** A taste the player made up: the player's own words after each beginning, the name first. Stays in the profile. */
export interface Recipe { number: number; lines: string[] }
export const RECIPES_KEPT = 60, RECIPE_MAX = 24, FIRST_RECIPE = 1000;
export const nextNumber = (p: Profile): number => (p.recipes.at(-1)?.number ?? FIRST_RECIPE - 1) + 1;

export interface StageRecord { stars: number; accuracy: number; plays: number }

export interface Profile {
  id: string;
  name: string;
  character: Character;
  tempo: Tempo;
  /** Last automatic pace per mini game. */
  paces: Record<string, number>;
  showKeyboard: boolean;
  /** False: play without a clock. */
  timed: boolean;
  brews: Brew[];
  /** Never part of the play data: a child wrote this. */
  recipes: Recipe[];
  /** Every ingredient ever used. */
  tasted: string[];
  breaksOn: boolean;
  /** Movement breaks finished. */
  breaks: number;
  /** Small exercises that were ever finished, see content/gym.ts. */
  gym: string[];
  updatedAt: string;
  stages: Record<string, StageRecord>;
  clues: string[];
  /** One-off feats, e.g. "kart-first"; achievements are derived from these. */
  feats: string[];
  keys: KeyStats;
  attempts: Attempts;
  /** Letters once mastered; never taken away. */
  mastered: string[];
  sweets: number;
  /** Good letters that were tapped on a screen: they count for prizes, not for knowing a letter. */
  taps: number;
  /** Rooms that were ever lost, for the comeback prize. */
  lost: string[];
  /** Breaks per day, to suggest stopping in time: [day, breaks]. */
  breaksToday: [string, number];
  bestCombo: number;
  bestSpeed: number;
  days: string[];
  achievements: string[];
  /** Parts of the hero that were open when the editor was last visited, e.g. "hat-pet". */
  seen: string[];
  /** The Bezorgronde; missing until the player has been there. */
  daily?: Daily;
}

export const NAME_MAX = 14;

export function newProfile(name: string, character: Character): Profile {
  return {
    id: `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
    name: name.trim().slice(0, NAME_MAX), character, tempo: 'auto', paces: {}, showKeyboard: true, timed: true, brews: [], recipes: [], tasted: [], breaksOn: true, breaks: 0, gym: [],
    updatedAt: new Date().toISOString(), stages: {}, clues: [], feats: [], keys: {},
    attempts: {}, mastered: [], sweets: 0, taps: 0, lost: [], breaksToday: ['', 0], bestCombo: 0, bestSpeed: 0, days: [], achievements: [],
    seen: openParts().map(partId),
  };
}

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const count = (v: unknown, max = 1e9) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(0, v)) : 0;
const strings = (v: unknown) =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string'))] : [];

/** Rebuilds a profile from untrusted data (a file or storage); null if it is not one. */
export function parseProfile(raw: unknown): Profile | null {
  if (!isObj(raw) || typeof raw.id !== 'string' || !raw.id) return null;
  if (typeof raw.name !== 'string' || !raw.name.trim()) return null;
  const c = isObj(raw.character) ? raw.character : {};
  const character = { ...DEFAULT_CHARACTER };
  for (const part of Object.keys(CHARACTER_OPTIONS) as (keyof Character)[]) {
    const value = c[part];
    if (typeof value === 'string' && CHARACTER_OPTIONS[part].includes(value)) character[part] = value;
  }
  const stages: Profile['stages'] = {};
  for (const [id, s] of Object.entries(isObj(raw.stages) ? raw.stages : {})) {
    if (isObj(s)) stages[id] = { stars: Math.floor(count(s.stars, 3)), accuracy: count(s.accuracy, 1), plays: count(s.plays) };
  }
  const keys: KeyStats = {};
  for (const [ch, s] of Object.entries(isObj(raw.keys) ? raw.keys : {})) {
    if (isObj(s) && ch.length === 1) keys[ch] = { hits: count(s.hits), misses: count(s.misses) };
  }
  const attempts: Attempts = {};
  for (const [ch, list] of Object.entries(isObj(raw.attempts) ? raw.attempts : {})) {
    if (ch.length === 1 && typeof list === 'string' && /^[01]*$/.test(list)) attempts[ch] = list.slice(-ATTEMPTS_KEPT);
  }
  const hits = Object.values(keys).reduce((n, k) => n + k.hits, 0);
  // Older saves only have lifetime totals.
  const mastered = Array.isArray(raw.mastered) ? strings(raw.mastered)
    : Object.entries(keys).filter(([, k]) => k.hits >= 30 && k.hits / (k.hits + k.misses) >= 0.95).map(([ch]) => ch);
  const brews = (Array.isArray(raw.brews) ? raw.brews : []).flatMap((b): Brew[] =>
    isObj(b) && typeof b.name === 'string' ? [{ name: b.name.slice(0, 40), parts: strings(b.parts).slice(0, 8) }] : []).slice(-BREWS_KEPT);
  // Missing in saves from before world 6.
  const recipes = (Array.isArray(raw.recipes) ? raw.recipes : []).flatMap((r): Recipe[] => {
    if (!isObj(r) || !Array.isArray(r.lines) || !r.lines.length || !r.lines.every((x) => typeof x === 'string')) return [];
    return [{ number: Math.floor(count(r.number)) || FIRST_RECIPE, lines: (r.lines as string[]).slice(0, 4).map((x) => x.slice(0, RECIPE_MAX)) }];
  }).slice(-RECIPES_KEPT);
  const paces: Profile['paces'] = {};
  for (const [game, pace] of Object.entries(isObj(raw.paces) ? raw.paces : {})) paces[game] = count(pace, 10);
  const tempo = typeof raw.tempo === 'string' && (raw.tempo === 'auto' || Object.hasOwn(TEMPO, raw.tempo)) ? (raw.tempo as Tempo) : 'auto';
  // Saves from before the automatic pace: switch over, starting from the tempo that was chosen.
  const old = !isObj(raw.paces) && tempo !== 'auto';
  if (old) for (const game of ['splash', 'hap', 'kart', 'boss']) paces[game] = TEMPO[tempo];
  const date = typeof raw.updatedAt === 'string' && !Number.isNaN(Date.parse(raw.updatedAt));
  const daily = parseDaily(raw.daily);
  const sweets = typeof raw.sweets === 'number' ? count(raw.sweets) : hits, achievements = strings(raw.achievements);
  return {
    id: raw.id, name: raw.name.trim().slice(0, NAME_MAX), character,
    tempo: old ? 'auto' : tempo, paces,
    showKeyboard: raw.showKeyboard !== false, timed: raw.timed !== false, brews, recipes, tasted: strings(raw.tasted), breaksOn: raw.breaksOn !== false, breaks: count(raw.breaks), gym: strings(raw.gym),
    updatedAt: date ? (raw.updatedAt as string) : new Date(0).toISOString(),
    stages, clues: strings(raw.clues), feats: strings(raw.feats), keys,
    attempts, mastered, sweets, taps: count(raw.taps), lost: strings(raw.lost),
    breaksToday: Array.isArray(raw.breaksToday) && typeof raw.breaksToday[0] === 'string' ? [raw.breaksToday[0], count(raw.breaksToday[1])] : ['', 0],
    bestCombo: count(raw.bestCombo), bestSpeed: count(raw.bestSpeed),
    days: strings(raw.days), achievements,
    seen: parseSeen(raw.seen, { character, sweets, achievements }),
    ...(daily && { daily }),
  };
}

const FILE_KIND = 'snoepfabriek-profiel';

export function exportProfile(p: Profile): string {
  return JSON.stringify({ kind: FILE_KIND, version: 1, profile: p }, null, 2);
}

export function importProfile(text: string): Profile | null {
  try {
    const data: unknown = JSON.parse(text);
    return isObj(data) && data.kind === FILE_KIND && data.version === 1 ? parseProfile(data.profile) : null;
  } catch {
    return null;
  }
}

/** This many mistakes make a letter a hard one. */
export const HARD_LETTER = 8;

export interface RoundResult {
  stageId: string;
  stars: number;
  accuracy: number;
  speed: number;
  bestCombo: number;
  keys: KeyStats;
  attempts: Attempts;
  clean: number;
  feats: string[];
  clue?: string;
  day: string;
  /** Good letters that were tapped; `keys` and `attempts` are empty then. */
  taps?: number;
}

/** Adds one finished round to the profile and returns newly mastered letters. Best scores never go down. */
export function applyRound(p: Profile, r: RoundResult): string[] {
  for (const [ch, s] of Object.entries(r.keys)) {
    const total = (p.keys[ch] ??= { hits: 0, misses: 0 });
    total.hits += s.hits;
    total.misses += s.misses;
  }
  for (const [ch, list] of Object.entries(r.attempts)) p.attempts[ch] = ((p.attempts[ch] ?? '') + list).slice(-ATTEMPTS_KEPT);
  const fresh = Object.keys(r.attempts).filter((ch) => !p.mastered.includes(ch) && masters(p.attempts[ch]));
  p.mastered.push(...fresh);
  const feats = [...r.feats];
  if (fresh.some((ch) => (p.keys[ch]?.misses ?? 0) >= HARD_LETTER)) feats.push('letter-tamer');
  p.sweets += r.clean;
  p.taps += r.taps ?? 0;
  p.bestCombo = Math.max(p.bestCombo, r.bestCombo);
  if (!p.days.includes(r.day)) p.days.push(r.day);
  if (r.stars === 0) {
    if (!p.lost.includes(r.stageId)) p.lost.push(r.stageId);
    p.feats = [...new Set([...p.feats, ...feats])];
    return fresh;
  }
  if (p.lost.includes(r.stageId)) feats.push('comeback');
  const old = p.stages[r.stageId];
  p.stages[r.stageId] = {
    stars: Math.max(old?.stars ?? 0, r.stars),
    accuracy: Math.max(old?.accuracy ?? 0, r.accuracy),
    plays: (old?.plays ?? 0) + 1,
  };
  p.bestSpeed = Math.max(p.bestSpeed, r.speed);
  p.feats = [...new Set([...p.feats, ...feats])];
  if (r.clue && !p.clues.includes(r.clue)) p.clues.push(r.clue);
  return fresh;
}

/** Opens a room without winning it, so that nobody gets stuck. */
export function passRoom(p: Profile, stageId: string, clue?: string): void {
  p.stages[stageId] ??= { stars: 0, accuracy: 0, plays: 0 };
  if (clue && !p.clues.includes(clue)) p.clues.push(clue);
}
