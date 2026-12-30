import { CHARACTER_OPTIONS, DEFAULT_CHARACTER, type Character } from '../content/character';
import type { KeyStats } from './typing';

export type Tempo = 'rustig' | 'stoer' | 'turbo';
export const TEMPO: Record<Tempo, number> = { rustig: 0.6, stoer: 1, turbo: 1.6 };

export interface StageRecord { stars: number; accuracy: number; plays: number }

export interface Profile {
  id: string;
  name: string;
  character: Character;
  tempo: Tempo;
  showKeyboard: boolean;
  updatedAt: string;
  stages: Record<string, StageRecord>;
  clues: string[];
  /** One-off feats, e.g. "kart-first"; achievements are derived from these. */
  feats: string[];
  keys: KeyStats;
  bestCombo: number;
  bestSpeed: number;
  days: string[];
  achievements: string[];
}

export const NAME_MAX = 14;

export function newProfile(name: string, character: Character): Profile {
  return {
    id: `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
    name: name.trim().slice(0, NAME_MAX), character, tempo: 'rustig', showKeyboard: true,
    updatedAt: new Date().toISOString(), stages: {}, clues: [], feats: [], keys: {},
    bestCombo: 0, bestSpeed: 0, days: [], achievements: [],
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
  const date = typeof raw.updatedAt === 'string' && !Number.isNaN(Date.parse(raw.updatedAt));
  return {
    id: raw.id, name: raw.name.trim().slice(0, NAME_MAX), character,
    tempo: typeof raw.tempo === 'string' && Object.hasOwn(TEMPO, raw.tempo) ? (raw.tempo as Tempo) : 'rustig',
    showKeyboard: raw.showKeyboard !== false,
    updatedAt: date ? (raw.updatedAt as string) : new Date(0).toISOString(),
    stages, clues: strings(raw.clues), feats: strings(raw.feats), keys,
    bestCombo: count(raw.bestCombo), bestSpeed: count(raw.bestSpeed),
    days: strings(raw.days), achievements: strings(raw.achievements),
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

export interface RoundResult {
  stageId: string;
  stars: number;
  accuracy: number;
  speed: number;
  bestCombo: number;
  keys: KeyStats;
  feats: string[];
  clue?: string;
  day: string;
}

/** Adds one finished round to the profile. Best scores never go down. */
export function applyRound(p: Profile, r: RoundResult): void {
  for (const [ch, s] of Object.entries(r.keys)) {
    const total = (p.keys[ch] ??= { hits: 0, misses: 0 });
    total.hits += s.hits;
    total.misses += s.misses;
  }
  p.bestCombo = Math.max(p.bestCombo, r.bestCombo);
  if (!p.days.includes(r.day)) p.days.push(r.day);
  if (r.stars === 0) return;
  const old = p.stages[r.stageId];
  p.stages[r.stageId] = {
    stars: Math.max(old?.stars ?? 0, r.stars),
    accuracy: Math.max(old?.accuracy ?? 0, r.accuracy),
    plays: (old?.plays ?? 0) + 1,
  };
  p.bestSpeed = Math.max(p.bestSpeed, r.speed);
  p.feats = [...new Set([...p.feats, ...r.feats])];
  if (r.clue && !p.clues.includes(r.clue)) p.clues.push(r.clue);
}
