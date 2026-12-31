import { expect, test } from 'vitest';
import { CHARACTER_OPTIONS, DEFAULT_CHARACTER, FIRST_OPTIONS, PART_LEVELS, type Character } from '../src/content/character';
import { lockOf, markSeen, newParts, openParts, partId, partOf, PARTS } from '../src/core/parts';
import { t } from '../src/content/nl';
import { ACHIEVEMENTS } from '../src/core/achievements';
import { exportProfile, importProfile, newProfile, parseProfile } from '../src/core/profile';
import { heroMarkup } from '../src/ui/character';

const ids = (list: Parameters<typeof partId>[0][]) => list.map(partId);
const old = { id: 'x', name: 'Oud', character: { ...DEFAULT_CHARACTER, extra: undefined } };

test('every part has a drawing, and every locked part exists', () => {
  for (const { kind, option } of PARTS) expect(heroMarkup({ ...DEFAULT_CHARACTER, [kind]: option }), option).not.toContain('undefined');
  for (const shape of CHARACTER_OPTIONS.shape) for (const extra of CHARACTER_OPTIONS.extra) expect(heroMarkup({ ...DEFAULT_CHARACTER, shape, extra })).not.toMatch(/undefined|NaN/);
  for (const [kind, levels] of Object.entries(PART_LEVELS)) for (const option of Object.keys(levels)) expect(CHARACTER_OPTIONS[kind as keyof Character]).toContain(option);
  for (const a of ACHIEVEMENTS) if (a.hat ?? a.shape ?? a.extra) expect(partOf(a)).toBeDefined();
});

test('everything that was free before stays free, and the default hero is free', () => {
  const free = ids(openParts());
  for (const [kind, options] of Object.entries(FIRST_OPTIONS)) for (const option of options) {
    expect(PARTS.map(partId)).toContain(`${kind}-${option}`);
    if (!ACHIEVEMENTS.some((a) => a.hat === option)) expect(free).toContain(`${kind}-${option}`);
  }
  for (const [kind, option] of Object.entries(DEFAULT_CHARACTER)) expect(free).toContain(`${kind}-${option}`);
});

test('a level opens a part, which is new until it has been seen and never closes again', () => {
  const p = newProfile('Test', DEFAULT_CHARACTER);
  expect(newParts(p)).toEqual([]);
  expect(lockOf({ kind: 'extra', option: 'sjaal' }, p)).toEqual({ level: 2 });
  p.sweets = 100;
  expect(ids(newParts(p))).toEqual(['extra-sjaal']);
  markSeen(p);
  expect(newParts(p)).toEqual([]);
  p.sweets = 0;
  expect(lockOf({ kind: 'extra', option: 'sjaal' }, p)).toBeUndefined();
});

test('a prize opens a part', () => {
  const p = newProfile('Test', DEFAULT_CHARACTER);
  expect(lockOf({ kind: 'shape', option: 'robot' }, p)).toMatchObject({ prize: { id: 'arcade' } });
  p.achievements.push('arcade');
  expect(ids(newParts(p))).toEqual(['shape-robot']);
});

test('an old save sees what came out since as new, not what it already had', () => {
  const p = parseProfile({ ...old, sweets: 350, achievements: ['kart'] })!;
  expect(p.character.extra).toBe('geen');
  expect(ids(newParts(p))).toEqual(['shape-cupcake', 'shape-octopus', 'extra-bril', 'extra-sjaal']);
  // A hat that is won later is new as well.
  p.achievements.push('world1');
  expect(ids(newParts(p))).toContain('hat-kroon');
});

test('a hero someone wears stays valid, and odd values are dropped', () => {
  const p = parseProfile({ ...old, character: { ...DEFAULT_CHARACTER, hat: 'kroon', extra: '<script>' }, seen: ['shape-kat', 'shape-kat', 7, 'shape-<b>', {}] })!;
  expect(p.character).toMatchObject({ hat: 'kroon', extra: 'geen' });
  expect(lockOf({ kind: 'hat', option: 'kroon' }, p)).toBeUndefined();
  expect(p.seen).toEqual(['shape-kat']);
  expect(parseProfile({ ...old, seen: 'shape-robot' })!.seen).not.toContain('shape-robot');
  markSeen(p);
  expect(importProfile(exportProfile(p))).toEqual(p);
});

test('part names in Dutch belong to parts that exist', () => {
  for (const [kind, names] of Object.entries(t.partNames)) for (const option of Object.keys(names)) expect(CHARACTER_OPTIONS[kind as keyof typeof CHARACTER_OPTIONS]).toContain(option);
});
