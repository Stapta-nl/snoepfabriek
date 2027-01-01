import { expect, test } from 'vitest';
import { EXAMPLE, exampleRecords } from '../src/content/example';
import { band, gameOf, overview, percent } from '../src/core/overview';
import { dayNumber } from '../src/core/streak';
import { anonymous, exportRecords, playersIn, type PlayRecord } from '../src/core/telemetry';

/** Invented records; the time has no zone, so the day is the same everywhere. */
const make = (day: number, extra: Partial<PlayRecord> = {}): PlayRecord => ({
  player: 'a', at: `2026-03-${String(day).padStart(2, '0')}T16:00:00`, version: 'test', stage: 'w1-hal', kind: 'game', outcome: 'won', seconds: 120,
  tempo: 'auto', keyboardShown: true, keys: { f: { hits: 90, misses: 10 } }, reaction: {}, mixups: {}, bestCombo: 0, detail: {}, ...extra,
});
const look = (...records: PlayRecord[]) => overview(records, 'a')!;

test('play time is added up per day and days off stay empty', () => {
  const o = look(make(1), make(1), make(4, { seconds: 60 }));
  expect(o).toMatchObject({ days: 2, rounds: 3, seconds: 300, first: dayNumber('2026-3-1'), last: dayNumber('2026-3-4') });
  expect(o.time).toHaveLength(14);
  expect(o.time.slice(-4).map((d) => d.seconds)).toEqual([240, 0, 0, 60]);
});

test('practice counts as time but not as accuracy, and breaks not at all', () => {
  const o = look(make(1), make(1, { kind: 'practice', seconds: 9000, keys: { j: { hits: 50, misses: 0 } } }), make(2, { kind: 'break' }));
  expect(o).toMatchObject({ days: 1, rounds: 1, seconds: 240, letters: { f: { right: 90, presses: 100 } } });
  expect(o.letters.j).toBeUndefined();
});

test('tapped games count as time and as played, without saying anything about typing', () => {
  const o = look(make(1), make(1, { touch: true, keys: { f: { hits: 0, misses: 90 } }, mixups: { 'f>d': 90 } }), make(1, { kind: 'practice', touch: true }));
  expect(o).toMatchObject({ rounds: 2, tapped: 1, seconds: 360, letters: { f: { right: 90, presses: 100 } }, mixups: [] });
  expect(o.games).toMatchObject([{ game: 'splash', played: 2 }]);
  expect(look(make(1)).tapped).toBe(0);
});

test('riddles count as played, without saying anything about typing', () => {
  const o = look(make(1, { stage: 'w1-deur' }), make(1, { stage: 'w2-reiger' }), make(1, { stage: 'arcade-wie' }));
  expect(o).toMatchObject({ rounds: 3, accuracy: [], letters: {} });
  expect(o.games.map((g) => [g.game, g.played])).toEqual([['wie', 2], ['door', 1]]);
});

test('rounds that were quit keep their time and letters, and are counted apart', () => {
  const o = look(make(1, { outcome: 'quit', fun: 1 }), make(1, { fun: 3 }), make(1));
  expect(o.games).toEqual([{ game: 'splash', played: 3, stopped: 1, fun: [1, 0, 1] }]);
  expect(o.accuracy[0]!.presses).toBe(300);
});

test('small samples lead to no conclusions', () => {
  const o = look(make(1, { keys: { f: { hits: 3, misses: 2 } }, mixups: { 'f>d': 2 } }));
  expect(o).toMatchObject({ accuracy: [], mixups: [], trend: undefined });
  expect(band(o.letters.f)).toBeUndefined();
  expect(look(make(1), make(2)).trend).toBeUndefined();
});

test('letters are judged on the latest tries', () => {
  const o = look(make(3, { keys: { f: { hits: 60, misses: 0 } } }), make(1, { keys: { f: { hits: 20, misses: 80 } } }));
  expect(percent(o.letters.f!)).toBe(100);
  expect([84, 85, 95].map((right) => band({ right, presses: 100 }))).toEqual([0, 1, 2]);
});

test('a trend compares the first days with the last and names new letters', () => {
  const day = (n: number, misses: number, extra = {}) => make(n, { keys: { f: { hits: 200 - misses, misses }, ...extra } });
  expect(look(day(1, 40), day(2, 40), day(3, 20), day(4, 20)).trend).toEqual({ change: 'up', from: 80, to: 90, newLetters: [] });
  expect(look(day(1, 20), day(2, 40, { t: { hits: 9, misses: 1 } })).trend).toMatchObject({ change: 'down', newLetters: ['t'] });
  expect(look(day(1, 20), day(2, 16)).trend).toMatchObject({ change: 'same' });
});

test('mix-ups show the most common pairs and what the keys have in common', () => {
  const o = look(make(1, { mixups: { 's>d': 4, 'f>j': 4, 'e>c': 5, 'a>l': 1, 'f> ': 9, 'f>Backspace': 9 } }), make(2, { mixups: { 's>d': 4 } }));
  expect(o.mixups).toEqual([
    { expected: 's', typed: 'd', times: 8, why: 'neighbour' }, { expected: 'e', typed: 'c', times: 5, why: 'finger' }, { expected: 'f', typed: 'j', times: 4, why: 'mirror' },
  ]);
});

test('a mix-up that is rare for a much used letter is not called common', () => {
  expect(look(make(1, { keys: { f: { hits: 990, misses: 10 } }, mixups: { 'f>d': 10 } })).mixups).toEqual([]);
});

test('old and damaged records do not break anything', () => {
  const bad = [{ player: 'a' }, { player: 'a', at: 'soon', kind: 'game' }, { player: 'a', at: 5, kind: 'game' },
    { player: 'a', at: '2026-03-01T10:00:00', kind: 'game', stage: null, seconds: 'x', keys: { f: null, __proto__x: 3, j: { hits: -4, misses: NaN } }, mixups: [], fun: 7 },
    { player: 'a', at: '2026-03-01T10:00:00', kind: 'game', stage: 'gone', seconds: 60, keys: 'no', mixups: { 'f>d': 'many' } }] as unknown as PlayRecord[];
  expect(overview(bad, 'a')).toMatchObject({ rounds: 2, seconds: 60, accuracy: [], letters: {}, mixups: [], games: [{ game: 'other', played: 2, fun: [0, 0, 0] }] });
  expect(overview(bad.slice(0, 3), 'a')).toBeUndefined();
  expect(overview([], 'a')).toBeUndefined();
});

test('players keep apart, and their numbers match the download', () => {
  const records = [make(1, { player: 'b' }), make(1), make(2, { player: 'b' })];
  expect(overview(records, 'a')!.rounds).toBe(1);
  const ids = playersIn(records);
  const exported = (JSON.parse(exportRecords(records)) as { records: PlayRecord[] }).records;
  expect(exported.map((r) => r.player)).toEqual(records.map((r) => anonymous(ids.indexOf(r.player))));
});

test('the example fills every part of the overview', () => {
  const o = overview(exampleRecords(new Date(2026, 2, 20, 9)), EXAMPLE)!;
  expect(o.trend?.change).toBe('up');
  expect(o.mixups.length).toBeGreaterThan(1);
  expect(new Set(Object.values(o.letters).map(band))).toEqual(new Set([0, 1, 2]));
  expect(exampleRecords(new Date()).every((r) => gameOf(r.stage))).toBe(true);
  expect(gameOf('arcade-tweeling')).toBe('tweeling');
  expect(['ronde-bord', 'ronde-rit', 'ronde-race', 'ronde-niks'].map(gameOf)).toEqual(['bord', 'rit', 'rit', undefined]);
});
