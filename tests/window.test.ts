import { expect, test } from 'vitest';
import { scaleFor } from '../src/ui/window';

test('a large window is filled, whichever side is the tightest', () => {
  expect(scaleFor(2560, 1290, false)).toBeCloseTo(1.5);
  expect(scaleFor(1536, 2000, false)).toBeCloseTo(1.2);
});

test('a window the screens were made for stays as it is', () => {
  for (const height of [720, 800, 860]) expect(scaleFor(1280, height, false)).toBe(1);
});

test('a small window shrinks the page, but text stays readable and keys stay large enough to tap', () => {
  expect(scaleFor(1280, 648, false)).toBeCloseTo(0.9);
  expect(scaleFor(700, 560, false)).toBe(0.8);
  expect(scaleFor(1024, 600, true)).toBe(1);
});

test('phones have their own layout', () => {
  expect(scaleFor(390, 844, true)).toBe(1);
  expect(scaleFor(844, 390, false)).toBe(1);
});
