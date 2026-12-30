import { parseProfile } from '../src/core/profile';
import { expect, test } from 'vitest';
import { levelOf } from '../src/core/level';
import { PACE_MAX, Pacer } from '../src/core/pace';
import { streakOf } from '../src/core/streak';

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => `2026-3-${from + i}`);

test('streak grows daily and is still alive before playing today', () => {
  expect(streakOf(range(1, 3), '2026-3-3')).toMatchObject({ current: 3, best: 3, playedToday: true });
  expect(streakOf(range(1, 3), '2026-3-4')).toMatchObject({ current: 3, playedToday: false });
  expect(streakOf([], '2026-3-4')).toMatchObject({ current: 0, best: 0, spare: 2 });
  expect(streakOf(['2026-2-28', '2026-3-1'], '2026-3-1').current).toBe(2);
});

test('a spare sweet saves a missed day, and the record always stays', () => {
  expect(streakOf(range(1, 5), '2026-3-7')).toMatchObject({ current: 5, spare: 1, saved: 1 });
  expect(streakOf([...range(1, 5), '2026-3-7'], '2026-3-7')).toMatchObject({ current: 6, spare: 2, saved: 1 });
  expect(streakOf(range(1, 5), '2026-3-9')).toMatchObject({ current: 0, best: 5 });
  // Three school weeks without weekends: 2 to 20 March 2026.
  const weekdays = [...range(2, 6), ...range(9, 13), ...range(16, 20)];
  expect(streakOf(weekdays, '2026-3-20').current).toBe(15);
});

test('levels keep rising', () => {
  expect([0, 99, 100, 299, 300].map((n) => levelOf(n).level)).toEqual([1, 1, 2, 2, 3]);
  expect(levelOf(150)).toEqual({ level: 2, into: 50, size: 200 });
});

test('pace follows a fast accurate typist up and eases off for a struggling one', () => {
  const fast = new Pacer(0.6, true);
  for (let i = 0; i < 300; i++) fast.hit(0.3);
  expect(fast.pace).toBeGreaterThan(2);
  expect(fast.pace).toBeLessThanOrEqual(PACE_MAX);

  const slow = new Pacer(1, true);
  for (let i = 0; i < 40; i++) if (i % 4) slow.hit(1.5); else slow.miss();
  expect(slow.pace).toBeLessThan(1);
  const before = slow.pace;
  slow.struggle();
  expect(slow.pace).toBeLessThan(before);

  const fixed = new Pacer(1, false);
  fixed.hit(0.1);
  fixed.struggle();
  expect(fixed.pace).toBe(1);
});

test('saves from before world 2 keep working, and home-made lemonades are checked', () => {
  const old = parseProfile({ id: 'a', name: 'A', stages: { 'w1-baas': { stars: 2, accuracy: 0.9, plays: 1 } } })!;
  expect(old).toMatchObject({ timed: true, brews: [], tasted: [] });
  const odd = parseProfile({ id: 'a', name: 'A', timed: false, brews: [{ name: 'gekke kikker', parts: ['kaas', 3] }, 'x', null, { name: 5 }] })!;
  expect(odd).toMatchObject({ timed: false, brews: [{ name: 'gekke kikker', parts: ['kaas'] }] });
});
