import { RACE, RIDE, ROUND, type GameKind } from '../content/stage';
import { ARCADE, STAGES } from '../content/worlds';
import { dayKey, dayNumber } from './streak';
import type { PlayRecord } from './telemetry';
import { fingerFor, ROWS } from './typing';

/** Turns play data into the few figures a parent can use. Pure; stored data may be old or damaged. */

/** Days shown in the charts. */
const DAYS = 14;
/** Fewer key presses than this on one day say nothing about accuracy. */
export const MIN_DAY = 40;
/** The same number of tries after which the game itself starts to trust a letter. */
export const MIN_LETTER = 20;
/** Letters are judged on their latest tries, so a hard start never counts against a child for long. */
const RECENT = 60;
/** A mix-up is common when it happened this often, and for this share of the times the letter was typed. */
const MIN_MIXUP = 3, MIXUP_SHARE = 0.02;
/** A trend needs this many presses on both sides, and a difference of at least this many points. */
const MIN_TREND = 200, TREND_POINTS = 4;
/** The practice clock keeps running when a child walks away; practice itself takes a minute at most. */
const MAX_PRACTICE = 120;
/** Guessing and deducing: what goes wrong there is thinking, not typing. */
const RIDDLES: (GameKind | undefined)[] = ['door', 'wie'];

export interface Score { right: number; presses: number }
export interface Mixup { expected: string; typed: string; times: number; why?: 'neighbour' | 'mirror' | 'finger' }
export interface GameCount { game: GameKind | 'other'; played: number; stopped: number; /** Boring, fine, great. */ fun: [number, number, number] }
export interface Trend { change: 'up' | 'same' | 'down'; from: number; to: number; newLetters: string[] }
export interface Overview {
  /** Days are whole days since 1970, see `dayNumber`. */
  first: number; last: number;
  days: number; seconds: number; rounds: number;
  /** Games that were tapped on a screen: play time, but nothing about typing. */
  tapped: number;
  time: { day: number; seconds: number }[];
  accuracy: (Score & { day: number })[];
  trend?: Trend;
  letters: Record<string, Score>;
  mixups: Mixup[];
  games: GameCount[];
}

const isObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const count = (x: unknown): number => (typeof x === 'number' && Number.isFinite(x) && x > 0 ? x : 0);
const entries = (x: unknown): [string, unknown][] => (isObject(x) ? Object.entries(x) : []);
const add = (a: Score, b: Score): void => { a.right += b.right; a.presses += b.presses; };
const total = (list: Score[]): Score => list.reduce((sum, x) => { add(sum, x); return sum; }, { right: 0, presses: 0 });
/** Rounded down, like the percentage a child sees after a game. */
export const percent = (x: Score): number => (x.presses ? Math.floor((x.right / x.presses) * 100) : 0);

export function gameOf(stage: unknown): GameKind | undefined {
  const id = String(stage);
  if (id === RIDE || id === RACE) return 'rit';
  return STAGES.find((s) => s.id === id)?.game ?? ARCADE.find((a) => `arcade-${a.game}` === id || `${ROUND}${a.game}` === id)?.game;
}

/** What can be used of one record; undefined when it has no date or is a movement break. */
function read(r: PlayRecord) {
  const at = new Date(typeof r.at === 'string' ? r.at : NaN);
  if (Number.isNaN(at.getTime()) || (r.kind !== 'game' && r.kind !== 'practice')) return undefined;
  const game = gameOf(r.stage), isGame = r.kind === 'game', seconds = count(r.seconds);
  // In practice the key is lit and repeated, and tapping needs no fingers in place, so only typed games count for accuracy.
  const tapped = r.touch === true, typing = isGame && !tapped && !RIDDLES.includes(game);
  const keys: Record<string, Score> = Object.create(null);
  if (typing) for (const [ch, k] of entries(r.keys)) {
    if (!isObject(k)) continue;
    const right = count(k.hits);
    keys[ch] = { right, presses: right + count(k.misses) };
  }
  return {
    at: at.getTime(), day: dayNumber(dayKey(at)), game: game ?? 'other' as const, isGame, tapped: isGame && tapped, keys,
    seconds: isGame ? seconds : Math.min(seconds, MAX_PRACTICE), stopped: r.outcome === 'quit',
    mixups: typing ? entries(r.mixups) : [], fun: isGame && [1, 2, 3].includes(r.fun as number) ? r.fun! : 0,
  };
}

const LETTERS = ROWS.join('');
const place = (ch: string): [row: number, column: number] => {
  const row = ROWS.findIndex((r) => r.includes(ch));
  return [row, ROWS[row]?.indexOf(ch) ?? -1];
};

/** A fact about the keys. The game never knows which finger was used, so that is not claimed. */
function whyMixed(a: string, b: string): Mixup['why'] {
  const [rowA, colA] = place(a), [rowB, colB] = place(b);
  if (rowA === rowB && Math.abs(colA - colB) === 1) return 'neighbour';
  const [handA, fingerA] = fingerFor(a), [handB, fingerB] = fingerFor(b);
  if (fingerA !== fingerB) return undefined;
  return handA === handB ? 'finger' : 'mirror';
}

function trendOf(days: { day: number; keys: Record<string, Score> }[]): Trend | undefined {
  const half = Math.ceil(days.length / 2);
  const [early, late] = [days.slice(0, half), days.slice(half)].map((part) => ({
    ...total(part.flatMap((d) => Object.values(d.keys))), seen: new Set(part.flatMap((d) => Object.keys(d.keys))),
  }));
  if (!early || !late || early.presses < MIN_TREND || late.presses < MIN_TREND) return undefined;
  const from = percent(early), to = percent(late);
  return {
    from, to, change: to - from >= TREND_POINTS ? 'up' : from - to >= TREND_POINTS ? 'down' : 'same',
    newLetters: [...late.seen].filter((ch) => LETTERS.includes(ch) && !early.seen.has(ch)),
  };
}

/** Undefined when this player has nothing to show yet. */
export function overview(records: PlayRecord[], player: string): Overview | undefined {
  const rounds = records.filter((r) => r.player === player).map(read).filter((r) => r !== undefined).sort((a, b) => a.at - b.at);
  if (!rounds.length) return undefined;

  const byDay = new Map<number, { day: number; seconds: number; keys: Record<string, Score> }>();
  const mixed = new Map<string, number>(), typed: Record<string, number> = Object.create(null);
  const games = new Map<string, GameCount>();
  for (const r of rounds) {
    let day = byDay.get(r.day);
    if (!day) byDay.set(r.day, day = { day: r.day, seconds: 0, keys: Object.create(null) as Record<string, Score> });
    day.seconds += r.seconds;
    for (const [ch, k] of Object.entries(r.keys)) { typed[ch] = (typed[ch] ?? 0) + k.presses; add(day.keys[ch] ??= { right: 0, presses: 0 }, k); }
    for (const [pair, n] of r.mixups) mixed.set(pair, (mixed.get(pair) ?? 0) + count(n));
    if (!r.isGame) continue;
    let game = games.get(r.game);
    if (!game) games.set(r.game, game = { game: r.game, played: 0, stopped: 0, fun: [0, 0, 0] });
    game.played++;
    if (r.stopped) game.stopped++;
    if (r.fun) game.fun[r.fun - 1]!++;
  }

  const letters: Record<string, Score> = {};
  for (const r of [...rounds].reverse()) {
    for (const [ch, k] of Object.entries(r.keys)) {
      // The space bar is left out: the games never count a wrong space as a mistake.
      if (ch.length !== 1 || !LETTERS.includes(ch) || !k.presses) continue;
      const sum = letters[ch] ??= { right: 0, presses: 0 };
      if (sum.presses < RECENT) add(sum, k);
    }
  }

  const days = [...byDay.values()], last = days.at(-1)!.day;
  const enough = days.map((d) => ({ ...d, ...total(Object.values(d.keys)) })).filter((d) => d.presses >= MIN_DAY).slice(-DAYS);
  return {
    first: days[0]!.day, last, days: days.length, rounds: rounds.filter((r) => r.isGame).length, tapped: rounds.filter((r) => r.tapped).length,
    seconds: rounds.reduce((n, r) => n + r.seconds, 0),
    // Every calendar day, so that days off show as gaps.
    time: Array.from({ length: DAYS }, (_, i) => last - DAYS + 1 + i).map((day) => ({ day, seconds: byDay.get(day)?.seconds ?? 0 })),
    accuracy: enough.map(({ day, right, presses }) => ({ day, right, presses })),
    trend: trendOf(enough),
    letters,
    mixups: [...mixed].filter(([pair, n]) => n >= Math.max(MIN_MIXUP, (typed[pair[0]!] ?? 0) * MIXUP_SHARE) && pair.length === 3 && pair[1] === '>' && LETTERS.includes(pair[0]!) && LETTERS.includes(pair[2]!))
      .sort(([, a], [, b]) => b - a).slice(0, 3).map(([pair, times]) => ({ expected: pair[0]!, typed: pair[2]!, times, why: whyMixed(pair[0]!, pair[2]!) })),
    games: [...games.values()].sort((a, b) => b.played - a.played),
  };
}

/** 0 still practising, 1 going well, 2 going very well (the borders for stars); undefined with too few tries. */
export function band(x: Score | undefined): 0 | 1 | 2 | undefined {
  if (!x || x.presses < MIN_LETTER) return undefined;
  const share = x.right / x.presses;
  return share >= 0.95 ? 2 : share >= 0.85 ? 1 : 0;
}
