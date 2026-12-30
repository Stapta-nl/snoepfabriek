import { expect, test } from 'vitest';
import { DEFAULT_CHARACTER } from '../src/content/character';
import { unlockAchievements } from '../src/core/achievements';
import { applyRound, exportProfile, importProfile, newProfile, type RoundResult } from '../src/core/profile';
import { chooseTarget, starsFor, TypedWord, wordPicker } from '../src/core/typing';

const round = (over: Partial<RoundResult> = {}): RoundResult => ({
  stageId: 'w1-hal', stars: 2, accuracy: 0.9, speed: 40, bestCombo: 8, keys: { f: { hits: 9, misses: 1 } }, feats: [], day: '2026-1-1', ...over,
});

test('a word only advances on the right letter', () => {
  const w = new TypedWord('sla');
  expect(w.type('l')).toBe(false);
  expect([...'sla'].every((c) => w.type(c))).toBe(true);
  expect(w.done).toBe(true);
});

test('a started word keeps the focus', () => {
  const a = { word: new TypedWord('sla') }, b = { word: new TypedWord('las') };
  expect(chooseTarget([a, b], 'l')).toBe(b);
  b.word.type('l');
  expect(chooseTarget([a, b], 's')).toBeUndefined();
  expect(chooseTarget([a, b], 'a')).toBe(b);
});

test('word picker favours weak letters and avoids repeats', () => {
  const next = wordPicker(['jas', 'dak', 'fff', 'lol'], { d: { hits: 10, misses: 30 } });
  const picks = Array.from({ length: 2000 }, next);
  expect(picks.some((w, i) => w === picks[i - 1])).toBe(false);
  const n = (w: string) => picks.filter((x) => x === w).length;
  expect(n('dak')).toBeGreaterThan(n('jas'));
  expect(new Set(Array.from({ length: 50 }, wordPicker(['f'], {}))).size).toBe(1);
});

test('stars follow accuracy', () => {
  expect([starsFor(false, 1), starsFor(true, 0.5), starsFor(true, 0.85), starsFor(true, 0.95)]).toEqual([0, 1, 2, 3]);
});

test('best scores never go down and losing keeps practice', () => {
  const p = newProfile('Test', DEFAULT_CHARACTER);
  applyRound(p, round({ clue: 'spoor' }));
  applyRound(p, round({ stars: 1, accuracy: 0.6, clue: 'spoor' }));
  applyRound(p, round({ stars: 0, stageId: 'w1-zuig' }));
  expect(p.stages['w1-hal']).toEqual({ stars: 2, accuracy: 0.9, plays: 2 });
  expect(p.stages['w1-zuig']).toBeUndefined();
  expect(p.keys.f).toEqual({ hits: 27, misses: 3 });
  expect(p.clues).toEqual(['spoor']);
});

test('achievements unlock once', () => {
  const p = newProfile('Test', DEFAULT_CHARACTER);
  applyRound(p, round());
  expect(unlockAchievements(p).map((a) => a.id)).toEqual(['start']);
  expect(unlockAchievements(p)).toEqual([]);
});

test('export and import give the same player', () => {
  const p = newProfile('Zoë', { ...DEFAULT_CHARACTER, hat: 'pet' });
  applyRound(p, round({ clue: 'spoor', feats: ['perfect'] }));
  expect(importProfile(exportProfile(p))).toEqual(p);
});

test('import rejects other files and cleans up odd values', () => {
  for (const bad of ['', 'hoi', '[]', '{}', '{"kind":"snoepfabriek-profiel","version":1}']) expect(importProfile(bad)).toBeNull();
  const p = importProfile(JSON.stringify({ kind: 'snoepfabriek-profiel', version: 1, profile: {
    id: 'x', name: 'A'.repeat(99), character: { shape: '<script>', color: 'munt' }, tempo: 'constructor', stages: { a: { stars: 99 } }, keys: { f: { hits: 'x', misses: -4 } } } }))!;
  expect(p.name).toHaveLength(14);
  expect(p.character).toEqual({ ...DEFAULT_CHARACTER, color: 'munt' });
  expect(p.tempo).toBe('rustig');
  expect(p.stages.a!.stars).toBe(3);
  expect(p.keys.f).toEqual({ hits: 0, misses: 0 });
});
