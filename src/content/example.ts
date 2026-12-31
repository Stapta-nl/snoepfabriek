import type { PlayRecord } from '../core/telemetry';

/** Invented play data for a parent who has none yet. It is only drawn, never stored or downloaded. */
export const EXAMPLE = 'voorbeeld';

/** Days ago, rooms played that day, letters used and the share of mistakes. */
const PLAN: [ago: number, rooms: string[], letters: string, mistakes: number][] = [
  [13, ['w1-hal', 'w1-hal'], 'fjdk', 0.2], [12, ['w1-zuig', 'w1-hal', 'w1-zuig'], 'fjdksl', 0.18],
  [10, ['w1-zuig', 'w1-siroop'], 'fjdksla', 0.17], [8, ['w1-race', 'w1-race', 'arcade-kart'], 'fjdksla', 0.15],
  [7, ['w1-deur', 'w1-baas', 'w1-baas'], 'fjdksla', 0.13], [5, ['w2-lelies', 'arcade-kart'], 'fjdkslaen', 0.12],
  [3, ['w2-koor', 'w2-koor', 'arcade-kart', 'w2-lelies'], 'fjdkslaenir', 0.1], [1, ['w2-bellen', 'w2-brouw'], 'fjdkslaenirgh', 0.09],
  [0, ['w2-lantaarn', 'arcade-kart', 'w2-brouw'], 'fjdkslaenirgh', 0.08],
];
/** Some letters are harder than others, and some are mixed up. */
const HARD: Record<string, number> = { s: 3, l: 1.7, r: 2.4, g: 1.6, f: 0.3, j: 0.3, k: 0.6, e: 0.4 };
const MIXED: Record<string, string> = { s: 'd', l: 'k', r: 't', k: 'd' };

export function exampleRecords(now: Date): PlayRecord[] {
  return PLAN.flatMap(([ago, rooms, letters, mistakes]) => rooms.map((stage, i): PlayRecord => {
    const keys: PlayRecord['keys'] = {}, mixups: PlayRecord['mixups'] = {};
    for (const ch of letters) {
      const hits = 14 + ((ch.charCodeAt(0) + ago + i) % 9), misses = Math.round(hits * mistakes * (HARD[ch] ?? 1));
      keys[ch] = { hits, misses };
      if (MIXED[ch] && misses) mixups[`${ch}>${MIXED[ch]}`] = Math.ceil(misses / 2);
    }
    return {
      player: EXAMPLE, at: new Date(now.getFullYear(), now.getMonth(), now.getDate() - ago, 12, i).toISOString(), version: '', stage, kind: 'game', outcome: 'won',
      seconds: 150 + ((ago * 37 + i * 53) % 120), tempo: 'auto', keyboardShown: true, keys, reaction: {}, mixups, bestCombo: 0, detail: {},
      fun: stage === 'arcade-kart' || (ago + i) % 3 === 0 ? 3 : 2,
    };
  }));
}
