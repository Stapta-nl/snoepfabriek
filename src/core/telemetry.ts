import type { Tempo } from './profile';
import type { Attempts, KeyStats } from './typing';

/**
 * Play data for improving the game. It stays in this browser until a parent downloads it,
 * and the download never contains names: players become "speler-1", "speler-2", ...
 */
export interface PlayRecord {
  /** Internal profile id; replaced on export. */
  player: string;
  at: string;
  version: string;
  stage: string;
  kind: 'practice' | 'game' | 'break';
  outcome: 'won' | 'lost' | 'quit';
  seconds: number;
  tempo: Tempo;
  /** Game speed at the end; 1 is "stoer". Missing before 0.3. */
  pace?: number;
  paceStart?: number;
  /** Letters whose key still lit up at once. */
  hinted?: string;
  /** False when played without a clock. Missing before 0.4. */
  timed?: boolean;
  keyboardShown: boolean;
  /** True when letters were tapped on the screen: says nothing about ten-finger typing. Missing for a real keyboard, and before 0.6. */
  touch?: boolean;
  keys: KeyStats;
  /** Median milliseconds before pressing each letter correctly. */
  reaction: Record<string, number>;
  /** Mistakes as "expected>typed". */
  mixups: Record<string, number>;
  bestCombo: number;
  /** Game-specific numbers, such as lives left or place in the race. */
  detail: Record<string, number>;
  /** The child's own verdict: 1 boring, 2 fine, 3 great. */
  fun?: number;
}

const KEY = 'snoepfabriek-speeldata';
export const MAX_RECORDS = 1000;

function load(): PlayRecord[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(raw) ? raw.filter((r) => typeof r?.player === 'string') : [];
  } catch {
    return [];
  }
}

function write(records: PlayRecord[]): void {
  try { localStorage.setItem(KEY, JSON.stringify(records)); } catch { /* Play data is optional: never interrupt the game. */ }
}

export const telemetry = {
  add(record: PlayRecord): void { write([...load(), record].slice(-MAX_RECORDS)); },
  /** Rates the round that was just played. */
  rate(player: string, fun: number): void {
    const records = load();
    const last = records.findLast((r) => r.player === player && r.kind === 'game');
    if (last) { last.fun = fun; write(records); }
  },
  remove(player: string): void { write(load().filter((r) => r.player !== player)); },
  all(): PlayRecord[] { return load(); },
  export(): string { return exportRecords(load()); },
};

/** Player ids in the order of their number in the download: the first is "speler-1". */
export const playersIn = (records: PlayRecord[]): string[] => [...new Set(records.map((r) => r.player))];
export const anonymous = (index: number): string => `speler-${index + 1}`;

export function exportRecords(records: PlayRecord[]): string {
  const players = playersIn(records);
  return JSON.stringify({
    kind: 'snoepfabriek-speeldata', version: 1,
    records: records.map((r) => ({ ...r, player: anonymous(players.indexOf(r.player)) })),
  }, null, 1);
}

/** Collects what happens during one round. Times are in game seconds, so pauses do not count. */
export class Recorder {
  readonly keys: KeyStats = {};
  private readonly times: Record<string, number[]> = {};
  private readonly mixups: Record<string, number> = {};
  private last: number | undefined;
  private missed = false;
  readonly attempts: Attempts = {};
  /** Letters that were right first time; these earn a sweet, so random pressing does not pay. */
  clean = 0;

  hit(ch: string, now: number): void {
    (this.keys[ch] ??= { hits: 0, misses: 0 }).hits++;
    if (this.last !== undefined) (this.times[ch] ??= []).push((now - this.last) * 1000);
    this.last = now;
    if (!this.missed) { this.attempts[ch] = `${this.attempts[ch] ?? ''}1`; this.clean++; }
    this.missed = false;
  }

  miss(expected: string, typed: string, now: number): void {
    this.last = now;
    if (!expected) return;
    // Several wrong keys for one letter are one wrong attempt.
    if (!this.missed) this.attempts[expected] = `${this.attempts[expected] ?? ''}0`;
    this.missed = true;
    (this.keys[expected] ??= { hits: 0, misses: 0 }).misses++;
    const pair = `${expected}>${typed}`;
    this.mixups[pair] = (this.mixups[pair] ?? 0) + 1;
  }

  /** A try that failed without being a mistake: it only says that this key is not known by heart yet. */
  forgot(expected: string): void {
    if (!this.missed) this.attempts[expected] = `${this.attempts[expected] ?? ''}0`;
    this.missed = true;
  }

  /** One try of a Shift key. It counts for knowing that key and for nothing else. */
  shift(side: string, right: boolean): void { this.attempts[side] = `${this.attempts[side] ?? ''}${right ? 1 : 0}`; }

  summary(): Pick<PlayRecord, 'keys' | 'reaction' | 'mixups'> {
    const median = (list: number[]) => Math.round(list.sort((a, b) => a - b)[list.length >> 1]!);
    return {
      keys: this.keys, mixups: this.mixups,
      reaction: Object.fromEntries(Object.entries(this.times).map(([ch, list]) => [ch, median(list)])),
    };
  }
}
