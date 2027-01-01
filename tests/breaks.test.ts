import { beforeEach, expect, test } from 'vitest';
import { GYM, TRICKY } from '../src/content/gym';
import css from '../src/style.css?raw';
import { MOVES } from '../src/content/moves';
import { ACHIEVEMENTS } from '../src/core/achievements';
import { newProfile, parseProfile } from '../src/core/profile';
import { session } from '../src/core/session';
import { DEFAULT_CHARACTER } from '../src/content/character';

const player = () => newProfile('A', DEFAULT_CHARACTER);
beforeEach(() => { session.startBreak(player(), 'x'); });

/** Plays games of this length; returns after how many minutes which break came. */
function play(minutes: number, games: number): string[] {
  const list: string[] = [];
  for (let i = 1; i <= games; i++) {
    session.practised(minutes * 60);
    const due = session.due(true);
    if (due) list.push(`${due} ${i * minutes}`);
    if (due === 'mini') { session.startMini(); session.endMini(false); }
    if (due === 'big') session.startBreak(player(), 'x');
  }
  return list;
}

test.each([
  [1.5, 4, ['mini 3', 'big 6']], [2, 3, ['mini 4', 'big 6']], [2.25, 3, ['mini 4.5', 'big 6.75']], [2.5, 2, ['mini 2.5', 'big 5']],
])('games of %s minutes', (minutes, games, breaks) => {
  expect(play(minutes, games)).toEqual(breaks);
});

test('a small break waits for a good moment, and a big one does not', () => {
  session.practised(200);
  expect(session.due(false)).toBeUndefined();
  expect(session.due(true)).toBe('mini');
  session.practised(100);
  expect(session.due(false)).toBe('big');
});

test('two skips in a row mean no small breaks until the next big one', () => {
  session.startMini(); session.endMini(true); session.endMini(true);
  session.practised(160);
  expect(session.due(true)).toBeUndefined();
  session.startBreak(player(), 'x');
  session.practised(160);
  expect(session.due(true)).toBe('mini');
});

test('small breaks leave the count of big breaks alone', () => {
  const p = player();
  expect(session.startBreak(p, 'd')).toBe(1);
  session.startMini(); session.endMini(false);
  expect(session.startBreak(p, 'd')).toBe(2);
  expect(p.breaks).toBe(0);
});

const gym = Object.values(GYM).flat();
test('every exercise can be seen, is short and has an id of its own', () => {
  const all = [...gym, ...MOVES.flat()];
  expect(new Set(all.map((x) => x.id)).size).toBe(all.length);
  for (const x of [...gym.filter((g) => !g.poses), ...MOVES.flat()]) expect(css, x.id).toContain(`[data-move='${x.id}']`);
  for (const x of gym) { expect(x.seconds).toBeGreaterThanOrEqual(10); expect(x.seconds).toBeLessThanOrEqual(20); }
  for (const x of all) expect(x.text.length, x.id).toBeLessThanOrEqual(75);
  expect(gym.map((x) => x.id)).toContain(TRICKY);
  // These ids are in saved players.
  expect(gym.map((x) => x.id)).toEqual(expect.arrayContaining(['kiss', 'fan', 'bunny', 'wave', 'bloom', 'swap', 'count', 'claws', 'croc', 'hide', 'thumbs', 'spider', 'twins', 'pancake', 'wrists', 'hang', 'binoculars', 'blink']));
  expect(ACHIEVEMENTS.find((a) => a.id === 'gym')!.goal).toBeLessThan(gym.length);
});

test('saves from before the finger gym keep working', () => {
  expect(parseProfile({ id: 'a', name: 'A', breaks: 3 })).toMatchObject({ breaks: 3, gym: [] });
  expect(parseProfile({ id: 'a', name: 'A', gym: ['kiss', 3, 'kiss'] })!.gym).toEqual(['kiss']);
});

test('no two animations share a name, because the last one would replace the other', () => {
  const names = [...css.matchAll(/@keyframes ([\w-]+)/g)].map((m) => m[1]);
  expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([]);
});
