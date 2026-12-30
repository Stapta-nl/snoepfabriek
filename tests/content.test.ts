import { expect, test } from 'vitest';
import { CHARACTER_OPTIONS } from '../src/content/character';
import { CLUES, knownKeys, WORLD1, WORLDS } from '../src/content/world1';
import { ACHIEVEMENTS } from '../src/core/achievements';

test('every room only uses letters that were already taught', () => {
  for (const stage of WORLD1) {
    const known = knownKeys(stage.id);
    for (const ch of [...stage.words, stage.password ?? ''].join('')) expect(known, stage.id).toContain(ch);
  }
});

test('the first world teaches exactly the letters it promises', () => {
  expect([...knownKeys('w1-baas')].sort()).toEqual([...WORLDS[0]!.keys].sort());
});

test('references exist and ids are unique', () => {
  for (const stage of WORLD1) if (stage.clue) expect(CLUES).toHaveProperty(stage.clue);
  for (const a of ACHIEVEMENTS) if (a.hat) expect(CHARACTER_OPTIONS.hat).toContain(a.hat);
  expect(new Set(WORLD1.map((x) => x.id)).size).toBe(WORLD1.length);
  expect(new Set(ACHIEVEMENTS.map((x) => x.id)).size).toBe(ACHIEVEMENTS.length);
});
