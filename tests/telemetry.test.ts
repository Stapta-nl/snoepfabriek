import { expect, test } from 'vitest';
import { report } from '../scripts/telemetry-report.mjs';
import { exportRecords, Recorder, type PlayRecord } from '../src/core/telemetry';

function sample(player: string): PlayRecord {
  const r = new Recorder();
  r.hit('f', 1);
  r.hit('j', 1.5);
  r.miss('f', 'd', 2);
  r.hit('f', 2.25);
  return { player, at: '2026-01-01T10:00:00Z', version: 'test', stage: 'w1-hal', kind: 'game', outcome: 'won', seconds: 60, tempo: 'rustig', keyboardShown: true, bestCombo: 2, detail: {}, fun: 3, ...r.summary() };
}

test('recorder keeps mistakes and reaction times', () => {
  const r = sample('x');
  expect(r.keys).toEqual({ f: { hits: 2, misses: 1 }, j: { hits: 1, misses: 0 } });
  expect(r.reaction).toEqual({ f: 250, j: 500 });
  expect(r.mixups).toEqual({ 'f>d': 1 });
});

test('the download replaces player ids and can be summarised', () => {
  const text = exportRecords([sample('secret-a'), sample('secret-b'), sample('secret-a')]);
  expect(text).not.toContain('secret');
  const summary = report(JSON.parse(text));
  expect(summary).toContain('## speler-1: 2 games');
  expect(summary).toContain('| w1-hal | rustig | 2 | 100% | 0% | 75% | 3 | 60 | 3.0 |');
  expect(summary).toContain('f>d 2x');
});

test('tapped rounds are summarised apart and stay out of the letters', () => {
  const text = exportRecords([sample('a'), { ...sample('a'), touch: true }]);
  const summary = report(JSON.parse(text));
  expect(summary).toContain('| w1-hal | rustig | 1 |');
  expect(summary).toContain('| w1-hal | rustig (tapped) | 1 |');
  expect(summary).toContain('- f: 67% of 3,');
  expect(summary).toContain('f>d 1x');
});

test('the report refuses other files', () => {
  expect(() => report({})).toThrow();
});
