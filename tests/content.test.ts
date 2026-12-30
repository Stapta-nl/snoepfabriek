import { expect, test } from 'vitest';
import { CHARACTER_OPTIONS } from '../src/content/character';
import { MAX_LINE } from '../src/content/story';
import { ARCADE_GAMES, arcadeSource, arcadeStage, CLUES, knownKeys, WORLD1, WORLDS } from '../src/content/world1';
import { ACHIEVEMENTS } from '../src/core/achievements';

test('every room only uses letters that were already taught', () => {
  for (const stage of WORLD1) {
    const known = knownKeys(stage.id);
    for (const ch of [...stage.words, ...(stage.burst ?? []), stage.password ?? ''].join('')) expect(known, stage.id).toContain(ch);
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

test('story lines are short', () => {
  for (const stage of WORLD1) for (const beat of [...stage.intro, ...stage.outro]) {
    expect(beat.text?.length ?? 0, beat.text).toBeLessThanOrEqual(MAX_LINE);
  }
});

test('free play offers variety with known letters only', () => {
  for (const game of ARCADE_GAMES) {
    const reached = WORLD1.slice(0, WORLD1.indexOf(arcadeSource(game)) + 1);
    const { words } = arcadeStage(game, '', reached);
    expect(words.length, game).toBeGreaterThanOrEqual(4);
    for (const ch of words.join('')) expect(knownKeys(reached.at(-1)!.id)).toContain(ch);
    expect(words).not.toContain('kajak');
  }
});
