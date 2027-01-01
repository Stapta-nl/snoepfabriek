import { expect, test } from 'vitest';
import { ShiftJudge } from '../src/core/shift';
import { effort, fingerFor, LEFT, RIGHT, shiftFor, TypedWord } from '../src/core/typing';
import { Recorder } from '../src/core/telemetry';
import { applyRound, newProfile, nextNumber, parseProfile } from '../src/core/profile';
import { DEFAULT_CHARACTER } from '../src/content/character';

const key = (shift: boolean, side?: string, caps = false) => ({ shift, side, caps });
const start = () => { const notes: [string, boolean][] = []; return { notes, judge: new ShiftJudge((side, right) => notes.push([side, right])) }; };

test('a capital uses the Shift of the other hand', () => {
  expect([...'MKJPY'].map(shiftFor)).toEqual(Array(5).fill(LEFT));
  expect([...'DSGQB'].map(shiftFor)).toEqual(Array(5).fill(RIGHT));
  expect([fingerFor('M'), fingerFor(LEFT), fingerFor(RIGHT)]).toEqual(['ri', 'lp', 'rp']);
  expect(effort('Mees')).toBe(5);
  const word = new TypedWord('Mees');
  expect([word.type('m'), word.pos]).toEqual([true, 1]);
});

test('forgetting Shift is one try, whatever happens after it, and the letter waits', () => {
  const { judge, notes } = start();
  expect(judge.check('M', key(false))).toEqual({ go: false, help: LEFT });
  expect(judge.check('M', key(false))).toEqual({ go: false, help: LEFT, tip: 'again' });
  expect(judge.check('M', key(true, LEFT))).toEqual({ go: true });
  expect(judge.check('M', key(true, LEFT))).toEqual({ go: true });
  expect(notes).toEqual([[LEFT, false], [LEFT, true]]);
});

test('the other Shift works too, is a try that failed, and is mentioned once', () => {
  const { judge, notes } = start();
  expect(judge.check('D', key(true, LEFT))).toEqual({ go: true, tip: 'side' });
  expect(judge.check('D', key(true, LEFT))).toEqual({ go: true });
  expect(notes).toEqual([[RIGHT, false], [RIGHT, false]]);
});

test('nobody knows which Shift a tap or a sticky key was, so it says nothing', () => {
  const { judge, notes } = start();
  expect(judge.check('D', key(true))).toEqual({ go: true });
  expect(notes).toEqual([]);
});

test('one letter may come along while Shift goes up, then it has to be let go', () => {
  const { judge } = start();
  judge.check('M', key(true, LEFT));
  expect(judge.check('e', key(true, LEFT))).toEqual({ go: true });
  expect(judge.check('e', key(true, LEFT))).toEqual({ go: false, tip: 'held' });
  expect(judge.check('e', key(false))).toEqual({ go: true });
  expect(judge.check('s', key(true, LEFT))).toEqual({ go: true });
  expect(judge.check(' ', key(true, LEFT))).toEqual({ go: true });
});

test('a comma or full stop with Shift still down counts, with a tip', () => {
  const { judge, notes } = start();
  expect(judge.check('.', key(true, RIGHT))).toEqual({ go: true, tip: 'held' });
  expect(judge.check(',', key(false))).toEqual({ go: true });
  expect(notes).toEqual([]);
});

test('Caps Lock is no Shift, and never a mistake', () => {
  const { judge, notes } = start();
  expect(judge.check('M', key(false, undefined, true))).toEqual({ go: false, tip: 'caps', help: LEFT });
  expect(judge.check('e', key(false, undefined, true))).toEqual({ go: true, tip: 'caps' });
  expect(notes).toEqual([]);
});

test('Shift can be mastered, apart from the letters', () => {
  const recorder = new Recorder(), p = newProfile('Testje', DEFAULT_CHARACTER);
  for (let i = 0; i < 30; i++) recorder.shift(LEFT, true);
  expect(recorder.keys).toEqual({});
  const fresh = applyRound(p, { stageId: 'x', stars: 3, accuracy: 1, speed: 0, bestCombo: 0, keys: recorder.keys, attempts: recorder.attempts, clean: recorder.clean, feats: [], day: '2027-01-01' });
  expect(fresh).toEqual([LEFT]);
  expect(p.sweets).toBe(0);
});

test('a save from before world 6 opens, and damaged or endless recipes are cleaned up', () => {
  const { recipes: _, ...old } = newProfile('Testje', DEFAULT_CHARACTER);
  expect(parseProfile(old)?.recipes).toEqual([]);
  const good = { number: 1000, lines: ['knal', 'sneeuw', 'zeep', 'zee'] };
  expect(parseProfile({ ...old, recipes: [good, null, 'x', { number: 1, lines: [] }, { number: 2, lines: [3] }] })?.recipes).toEqual([good]);
  expect(parseProfile({ ...old, recipes: [{ number: 1000, lines: ['a'.repeat(500)] }] })?.recipes[0]!.lines[0]).toHaveLength(24);
  expect(parseProfile({ ...old, recipes: Array.from({ length: 90 }, (_, i) => ({ ...good, number: 1000 + i })) })?.recipes.map((r) => r.number)).toEqual(Array.from({ length: 60 }, (_, i) => 1030 + i));
});

test('the first taste of your own is number 1000', () => {
  expect(nextNumber(newProfile('Testje', DEFAULT_CHARACTER))).toBe(1000);
});
