import { describe, expect, it } from 'vitest';
import { t } from '../src/content/nl';
import { buildsOf, COMMON, CUSTOMERS, SENTENCES } from '../src/content/village';
import { ARCADE, knownKeys, STAGES } from '../src/content/worlds';
import {
  build, canRace, choose, finishOrder, focusOf, ghostSpeed, growth, ideasFor, kartParts, newDaily, noteLetters, noteOf, noteRide, openDay, ordersDone, packWords, parseDaily, plateau, practiceLines,
  questionOf, raceLength, ridesToPart, raceLine, returning, stepsOf, suggestCalm, usualPace, type Daily, type Race, type Ride,
} from '../src/core/daily';
import { deal, fair, friendly, lettersIn, wordsOf } from '../src/core/lines';
import { exportProfile, importProfile, newProfile, parseProfile } from '../src/core/profile';
import { dayNumber } from '../src/core/streak';
import { fingerFor } from '../src/core/typing';
import { DEFAULT_CHARACTER } from '../src/content/character';

/** Chance that is the same every time. */
function seeded(seed: number) {
  let x = seed;
  return () => { x = (x * 16807) % 2147483647; return x / 2147483647; };
}
const GOOD = '1'.repeat(20);
const all = 'abcdefghijklmnopqrstuvwxyz';
const attempts = (letters: string, extra: Record<string, string> = {}) => ({ ...Object.fromEntries([...letters].map((c) => [c, GOOD])), ...extra });
const share = (text: string, finger: string) => { const l = lettersIn(text); return [...l].filter((c) => fingerFor(c) === finger).length / l.length; };
const reached = STAGES.slice(STAGES.findIndex((s) => s.id === 'w2-baas')).map((s) => knownKeys(s.id));
const races = (...speeds: number[]): Race[] => speeds.map((speed, i) => ({ day: `2026-7-${i % 28 + 1}`, speed, right: 96 }));
const ride = (speed: number, right = 96, extra: Partial<Ride> = {}): Ride => ({ race: true, speed, right, times: {}, words: {}, ...extra });
const withRaces = (...speeds: number[]): Daily => ({ ...newDaily(), races: races(...speeds) });

describe('the village', () => {
  const texts = CUSTOMERS.flatMap((c) => [c.problem, c.more, ...c.stories.flatMap((s) => [s.question, s.answer]), ...c.builds.map((b) => b.use)]);
  it('has customers with a problem, three ideas and questions', () => {
    expect(CUSTOMERS.length).toBeGreaterThanOrEqual(10);
    for (const c of CUSTOMERS) {
      expect(c.builds).toHaveLength(3);
      expect(c.stories.length).toBeGreaterThanOrEqual(3);
      for (const s of c.stories) expect(s.question).toContain('?');
    }
    expect(new Set(CUSTOMERS.flatMap((c) => c.builds.map((b) => b.id))).size).toBe(CUSTOMERS.length * 3);
  });
  it('speaks in short lines', () => {
    expect(texts.filter((x) => x.length > 70)).toEqual([]);
    expect(new Set(texts).size).toBe(texts.length);
  });
  it('is not in the Speelhal, but its game has a name', () => {
    expect(ARCADE.some((a) => a.game === 'rit')).toBe(false);
    expect(t.games.rit).toBeTruthy();
  });
});

describe('words', () => {
  it('are common, different and kind to weak fingers', () => {
    expect(new Set(COMMON).size).toBe(COMMON.length);
    expect(COMMON.filter((w) => !friendly(w) || !/^[a-z]{2,8}$/.test(w))).toEqual([]);
  });
  it('friendly: little fingers, rows of weak fingers and jumps', () => {
    expect(friendly('appel')).toBe(false);
    expect(friendly('zwaar')).toBe(false);
    expect(friendly('nu')).toBe(false);
    expect(friendly('fiets')).toBe(true);
  });
  it('sentences have 20 to 30 letters, a capital, a full stop and little work for the little fingers', () => {
    expect(SENTENCES.length).toBeGreaterThanOrEqual(25);
    for (const x of SENTENCES) {
      expect(lettersIn(x).length, x).toBeGreaterThanOrEqual(20);
      expect(lettersIn(x).length, x).toBeLessThanOrEqual(30);
      expect(x).toMatch(/^[A-Z][A-Za-z, ]+\.$/);
      expect(x).not.toMatch(/[qxz]/i);
      for (const f of ['lp', 'rp']) expect(share(x, f), x).toBeLessThanOrEqual(0.15);
      for (const w of x.toLowerCase().match(/[a-z]+/g)!) expect(friendly(w), w).toBe(true);
    }
  });
  it('keep to the limits with any focus letters, at any place in the story', () => {
    for (const [i, known] of reached.entries()) {
      for (const focus of ['', 'k', 'ae', 'pq', 'zx', 'dse']) {
        const words = packWords(known.replace(/[^a-z]/g, ''), [...focus].filter((c) => known.includes(c)).join(''), 7, seeded(i + 1));
        expect(words.every((w) => [...w].every((c) => known.includes(c)) && w.length <= 7)).toBe(true);
        expect(fair(words, { min: 140, max: 160, little: 0.2 })).toBe(true);
        for (const f of ['lp', 'rp']) expect(share(words.join(''), f)).toBeLessThanOrEqual(0.2);
        expect(words.join('').split('q').length - 1).toBeLessThanOrEqual(3);
        expect(words.join('').length / words.length).toBeGreaterThan(3.8);
        expect(words.join('').length / words.length).toBeLessThan(5.2);
      }
    }
  // Every place in the story, with many tries each: 3 seconds on a quick machine at GitHub, more than 5 on a slow one.
  }, 30_000);
  it('lean on the focus letters, in at most half of the words', () => {
    const words = deal(wordsOf(all), { min: 140, max: 160, little: 0.2, focus: 'dgk' }, seeded(5)), letters = words.join('');
    const part = [...letters].filter((c) => 'dgk'.includes(c)).length / letters.length;
    expect(part).toBeGreaterThan(0.18);
    expect(part).toBeLessThanOrEqual(0.3);
    expect(words.filter((w) => /[dgk]/.test(w)).length).toBeLessThanOrEqual(words.length / 2);
  });
});

describe('lines', () => {
  it('practice: 20 to 30 taught letters, no Q, X or Z', () => {
    for (const [i, known] of reached.entries()) {
      for (let n = 1; n < 6; n++) {
        const lines = practiceLines(known, { ...newDaily(), focus: { letters: 'kz', days: 0, from: {} } }, seeded(i * 9 + n));
        expect(lines[0]).not.toBe(lines[1]);
        for (const line of lines) {
          expect([...lettersIn(line)].every((c) => known.includes(c)), line).toBe(true);
          expect(line).not.toMatch(/[qxz]/i);
          expect(lettersIn(line).length, line).toBeGreaterThanOrEqual(20);
          expect(lettersIn(line).length, line).toBeLessThanOrEqual(30);
          for (const f of ['lp', 'rp']) expect(share(line, f), line).toBeLessThanOrEqual(0.15);
        }
        expect(lines[1].endsWith('.')).toBe([',', '.', '‹', '›'].every((m) => known.includes(m)));
      }
    }
  });
  it('practice uses the slowest words on a plateau at 94% or better', () => {
    const slow = wordsOf(all.replace(/[qxz]/g, '')).slice(0, 30);
    const d = { ...withRaces(...Array(10).fill(90)), words: Object.fromEntries([...slow.map((w) => [w, 900]), ...wordsOf(all).slice(200, 260).map((w) => [w, 200])]) };
    expect(practiceLines('abcdefghijklmnopqrstuvwxyz', d, seeded(3)).join(' ').split(' ').every((w) => slow.includes(w))).toBe(true);
  });
  it('races start with ten steady letters, and use only those', () => {
    const ten = 'aedhijklnr';
    expect(canRace(ten, attempts(ten))).toBe(true);
    expect(canRace(ten, attempts(ten, { n: '1'.repeat(17) + '000' }))).toBe(false);
    expect(canRace(ten, attempts(ten, { n: '1'.repeat(18) + '00' }))).toBe(true);
    expect(canRace(ten, attempts(ten, { n: '1'.repeat(19) }))).toBe(false);
    const line = raceLine(all, attempts(all, { t: '10' }), newDaily(), seeded(8));
    expect(line).toMatch(/^[a-z ]+$/);
    expect(line).not.toContain('t');
  });
  it('a race takes 75 seconds at the usual pace, between 60 and 160 letters', () => {
    expect(raceLength(80)).toBe(100);
    expect(raceLength(20)).toBe(60);
    expect(raceLength(300)).toBe(160);
    for (const pace of [20, 80, 300]) {
      const n = lettersIn(raceLine(all, attempts(all), { ...newDaily(), pace }, seeded(4))).length;
      expect(n).toBeGreaterThanOrEqual(raceLength(pace) - 6);
      expect(n).toBeLessThanOrEqual(raceLength(pace) + 6);
      expect(n).toBeLessThanOrEqual(160);
    }
  });
});

describe('focus letters', () => {
  const week = (letters: string) => [1, 2, 3].map((n) => ({ day: `2026-7-${n}`, letters: Object.fromEntries([...letters].map((c) => [c, 9])) }));
  it('takes letters under 90% first, then slow ones, at most two', () => {
    const a = attempts(all, { d: '1'.repeat(15) + '00000', g: '1'.repeat(17) + '000', h: '1'.repeat(16) + '0000' });
    expect(focusOf(all, a, {}, week(all))).toBe('dh');
    const times = { e: Array(15).fill(300), i: Array(15).fill(310), t: Array(15).fill(290), n: Array(15).fill(500), m: Array(14).fill(900) };
    expect(focusOf(all, attempts(all), times, week(all))).toBe('n');
    expect(focusOf(all, attempts(all, { d: '1'.repeat(15) + '00000' }), times, week(all))).toBe('dn');
  });
  it('18 of 20 is enough, and few tries say nothing', () => {
    expect(focusOf(all, attempts(all, { d: '1'.repeat(18) + '00', g: '000' }), {}, [])).toBe('');
  });
  it('adds a letter that was hardly seen, another one each time', () => {
    const seen = week(all.replace(/[bw]/g, ''));
    const first = focusOf(all, attempts(all), {}, seen);
    expect(first).toHaveLength(1);
    expect(focusOf(all, attempts(all), {}, seen, first)).not.toBe(first);
    expect(focusOf(all, attempts(all), {}, seen.slice(1))).toBe('');
  });
  it('has one letter per little finger, and never all on one finger', () => {
    const weak = (letters: string) => attempts(all, Object.fromEntries([...letters].map((c) => [c, '10'.repeat(10)])));
    expect(focusOf(all, weak('qaz'), {}, week(all))).toBe('a');
    expect(focusOf(all, weak('rfg'), {}, week(all))).toHaveLength(1);
    expect(focusOf(all, weak('edc'), {}, week(all.replace('k', '')))).toBe('ck');
  });
});

describe('races', () => {
  const day = (d: Daily, r: Ride, tapped = false) => { noteRide(d, r, tapped); return d; };
  it('count from 92% right first time; below that there is no ghost next time', () => {
    const d = withRaces(80, 90);
    day(d, ride(120, 91.9));
    expect(d.races).toHaveLength(2);
    expect(ghostSpeed(d)).toBe(0);
    day(d, ride(100, 92));
    expect(d.races).toHaveLength(3);
    expect(ghostSpeed(d)).toBe(90);
  });
  it('tapping says nothing about speed or growth, but the kart does get its ride', () => {
    const d = day(newDaily(), ride(300, 99, { times: { e: [100] } }), true);
    expect(d.races).toEqual([]);
    expect(d.times).toEqual({});
    expect(d.rights).toEqual([]);
    expect(d.rides).toBe(1);
  });
  it('the ghost is the median of the last five, times 0.9, 1 or 1.05', () => {
    const d = withRaces(10, 100, 80, 120, 90, 110);
    expect(ghostSpeed(d)).toBe(100);
    expect(ghostSpeed(d, 'rustig')).toBe(90);
    expect(ghostSpeed(d, 'snel')).toBe(105);
    expect(ghostSpeed(d, 'uit')).toBe(0);
    expect(ghostSpeed(withRaces(80))).toBe(0);
    expect(usualPace(d)).toBe(100);
  });
  it('suggests the calm one after two losses in a row', () => {
    const d = withRaces(80, 90);
    day(d, ride(80, 96, { won: false }));
    expect(suggestCalm(d)).toBe(false);
    day(d, ride(80, 96, { won: false }));
    expect(suggestCalm(d)).toBe(true);
    day(d, ride(99, 96, { won: true }));
    expect(suggestCalm(d)).toBe(false);
  });
  it('the start is the median of three races after two trials, and steps are 10% each', () => {
    const d = newDaily();
    for (const v of [300, 20, 90, 100, 110]) day(d, ride(v));
    expect(d.start).toBe(100);
    for (const v of [110, 110]) day(d, ride(v));
    expect(d.steps).toBe(1);
    expect(d.today.step).toBe(1);
    for (const v of [60, 60, 60, 60, 60]) day(d, ride(v));
    expect(d.steps).toBe(1);
    expect(stepsOf(races(1, 1, 130, 130, 130, 130, 130), 100)).toBe(3);
    expect(stepsOf(races(1, 1, 109, 109, 109, 109, 109), 100)).toBe(0);
    expect(stepsOf(races(1, 1, 130, 130, 130, 130, 130).map((r) => ({ ...r, right: 93 })), 100)).toBe(0);
  });
  it('the kart grows every three or four days, also for who makes mistakes, and speed steps come on top', () => {
    const d = newDaily(), days: number[] = [];
    for (let i = 1; i <= 30; i++) {
      const before = kartParts(d), left = ridesToPart(d);
      day(d, ride(50, 85, { race: false }));
      day(d, ride(50, 85));
      if (kartParts(d) > before) { days.push(i); expect(left).toBeLessThanOrEqual(2); }
    }
    expect(days[0]).toBe(3);
    expect(days.slice(1).every((n, i) => n - days[i]! >= 3 && n - days[i]! <= 4)).toBe(true);
    expect(d.races).toEqual([]);
    expect(d.rights).toHaveLength(60);
    expect(kartParts({ ...d, steps: 2 })).toBe(kartParts(d) + 2);
  });
  it('a plateau is ten races with less than 3% gain', () => {
    expect(plateau(races(...Array(9).fill(100)))).toBeUndefined();
    expect(plateau(races(...Array(10).fill(100)))).toBe('words');
    expect(plateau(races(100, 100, 100, 100, 100, 103, 103, 103, 103, 103))).toBeUndefined();
    expect(plateau(races(...Array(10).fill(100)).map((r) => ({ ...r, right: 93 })))).toBe('careful');
  });
  it('a plateau with mistakes gives three days without a ghost, and then it is back', () => {
    const d: Daily = { ...withRaces(...Array(9).fill(100)), since: 9 };
    d.races.forEach((r) => { r.right = 93; });
    day(d, ride(100, 93));
    const ghosts = [1, 2, 3, 4].map((n) => { openDay(d, `2026-8-${n}`, all, attempts(all), ['lantaarn', 'koor', 'sprong'], seeded(n)); const g = ghostSpeed(d); day(d, ride(100, 93)); return g > 0; });
    expect(ghosts).toEqual([false, false, false, true]);
  });
});

describe('a day', () => {
  const open = (d: Daily, day: string, seed = 1) => openDay(d, day, knownKeys('w2-baas'), {}, ['sprong', 'koor', 'lantaarn', 'bord', 'kart'], seeded(seed));
  const play = (d: Daily, orders = 3) => { for (let i = 0; i < orders; i++) finishOrder(d, 3, 95, 100); };
  it('offers two people with different games that are open', () => {
    const d = newDaily();
    open(d, '2026-7-1');
    const [a, b] = d.today.offers;
    expect(a!.customer).not.toBe(b!.customer);
    expect(a!.game).not.toBe(b!.game);
    expect([a!.game, b!.game]).not.toContain('kart');
  });
  it('stays the same day until midnight, then starts again without a word about what was left', () => {
    const d = newDaily();
    open(d, '2026-7-1');
    choose(d, d.today.offers[0]!.customer);
    play(d, 1);
    open(d, '2026-7-1', 7);
    expect(ordersDone(d, '2026-7-1')).toBe(1);
    open(d, '2026-7-9');
    expect(ordersDone(d, '2026-7-9')).toBe(0);
    expect(d.today).toMatchObject({ customer: '', stars: [], build: '' });
    expect(d.village).toEqual({});
  });
  it('keeps a day with three orders until something was built', () => {
    const d = newDaily();
    open(d, '2026-7-1');
    const c = CUSTOMERS.find((x) => x.id === d.today.offers[0]!.customer)!;
    choose(d, c.id);
    play(d);
    const saved = parseDaily(JSON.parse(JSON.stringify(d)))!;
    open(saved, '2026-7-2');
    expect(saved.today).toMatchObject({ day: '2026-7-1', customer: c.id, build: '' });
    build(saved, c.builds[0]!.id);
    expect(saved.village[c.id]).toMatchObject({ last: '2026-7-1' });
    open(saved, '2026-7-2');
    expect(saved.today).toMatchObject({ day: '2026-7-2', customer: '', stars: [] });
  });
  it('builds only after three orders, and it is used on the next visit', () => {
    const d = newDaily();
    open(d, '2026-7-1');
    const c = CUSTOMERS.find((x) => x.id === d.today.offers[0]!.customer)!;
    choose(d, c.id);
    play(d, 2);
    build(d, c.builds[1]!.id);
    expect(d.village).toEqual({});
    play(d, 1);
    expect(returning(d, c)).toBeUndefined();
    build(d, c.builds[1]!.id);
    build(d, c.builds[2]!.id);
    expect(d.village[c.id]).toEqual({ builds: [c.builds[1]!.id], visits: 1, last: '2026-7-1' });
    expect(questionOf(d, c)).toBe(c.stories[0]!.question);
    expect(returning(d, c)).toEqual({ use: c.builds[1]!.use, answer: c.stories[0]!.answer });
    expect(ideasFor(d, c).map((b) => b.id)).not.toContain(c.builds[1]!.id);
  });
  it('goes on for months: everybody comes by and nothing runs out', () => {
    const d = newDaily(), rng = seeded(11);
    for (let i = 0; i < 220; i++) {
      const date = new Date(2026, 6, 1 + i);
      open(d, `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`, i + 1);
      expect(d.today.offers).toHaveLength(2);
      const c = CUSTOMERS.find((x) => x.id === d.today.offers[i % 2]!.customer)!;
      choose(d, c.id);
      play(d);
      const ideas = ideasFor(d, c);
      expect(new Set(ideas).size).toBe(3);
      build(d, ideas[i < 110 ? Math.floor(rng() * 3) : 0]!.id);
      expect(d.today.build).toBeTruthy();
    }
    expect(Object.keys(d.village)).toHaveLength(CUSTOMERS.length);
    for (const c of CUSTOMERS) expect(new Set(d.village[c.id]!.builds).size).toBe(buildsOf(c).length);
  });
  it('keeps the focus letters for two days that were played', () => {
    const d = newDaily(), a = attempts(all, { d: '10'.repeat(10) }), b = attempts(all, { g: '10'.repeat(10) });
    const at = (day: string, x: typeof a) => { openDay(d, day, all, x, ['lantaarn', 'koor'], seeded(2)); return d.focus.letters; };
    expect(at('2026-7-1', a)).toBe('d');
    play(d, 1);
    expect(at('2026-7-2', b)).toBe('d');
    expect(at('2026-7-3', b)).toBe('d');
    play(d, 1);
    expect(at('2026-7-4', b)).toBe('g');
  });
  it('says one true thing: a step, a letter, a line, or what went well', () => {
    const d = newDaily();
    openDay(d, '2026-7-1', all, attempts(all, { d: '1'.repeat(14) + '000000' }), ['lantaarn', 'koor'], seeded(1));
    finishOrder(d, 3, 88, 120);
    expect(noteOf(d, attempts(all, { d: '1'.repeat(14) + '000000' }))).toEqual({ kind: 'letters', letters: 120 });
    d.today.right = 97;
    expect(noteOf(d, {})).toEqual({ kind: 'right', right: 97 });
    d.today.line = [30, 24];
    expect(noteOf(d, {})).toEqual({ kind: 'line', from: 30, to: 24 });
    expect(noteOf(d, {}, false).kind).toBe('right');
    expect(noteOf(d, attempts(all))).toEqual({ kind: 'letter', letter: 'd', from: 14, to: 20 });
    d.today.step = 1;
    expect(noteOf(d, attempts(all)).kind).toBe('step');
  });
  it('compares a letter only with twenty tries from that morning', () => {
    const d = newDaily();
    openDay(d, '2026-7-1', all, attempts(all, { d: '1'.repeat(8) + '000' }), ['lantaarn', 'koor'], seeded(1));
    expect(d.focus).toMatchObject({ letters: 'd', from: {} });
    finishOrder(d, 3, 97, 120);
    expect(noteOf(d, attempts(all)).kind).toBe('right');
  });
  it('remembers letters of four days', () => {
    const d = newDaily();
    for (let i = 1; i < 9; i++) { noteLetters(d, `2026-7-${i}`, { e: { hits: 3 }, ' ': { hits: 9 } }); noteLetters(d, `2026-7-${i}`, { e: { hits: 2 } }); }
    expect(d.seen).toHaveLength(4);
    expect(d.seen.at(-1)).toEqual({ day: '2026-7-8', letters: { e: 5 } });
  });
});

describe('growth', () => {
  it('shows a median per week, from three weeks on', () => {
    const at = (day: string, speed: number): Race => ({ day, speed, right: 96 });
    // 29 June 2026 is a Monday.
    const two = [at('2026-6-29', 80), at('2026-7-5', 90), at('2026-7-6', 100)];
    expect(growth(two, 'speed')).toEqual([]);
    const three = [...two, at('2026-7-13', 110)];
    expect(growth(three, 'speed')).toEqual([
      { monday: dayNumber('2026-6-29'), value: 85 }, { monday: dayNumber('2026-7-6'), value: 100 }, { monday: dayNumber('2026-7-13'), value: 110 }]);
    expect(growth(three, 'right').map((w) => w.value)).toEqual([96, 96, 96]);
  });
});

describe('saves', () => {
  function busy(): Daily {
    const d = newDaily();
    for (let i = 1; i <= 8; i++) {
      openDay(d, `2026-7-${i}`, all, attempts(all, { d: '10'.repeat(10) }), ['lantaarn', 'koor', 'sprong'], seeded(i));
      choose(d, d.today.offers[0]!.customer);
      finishOrder(d, 3, 95, 100);
      noteRide(d, { race: false, speed: 80, right: 95, times: { e: [200, 210] }, words: { fiets: 250 }, line: [20, 18] });
      finishOrder(d, 2, 95, 100);
      noteRide(d, ride(90 + i * 4, 96, { won: i % 2 > 0 }));
      noteLetters(d, `2026-7-${i}`, { e: { hits: 20 } });
      if (i === 8) break;
      finishOrder(d, 3, 95, 100);
      build(d, ideasFor(d, CUSTOMERS.find((c) => c.id === d.today.customer)!)[0]!.id);
    }
    return d;
  }
  it('an old save stays exactly what it was, without the village', () => {
    const old = { id: 'a', name: 'Testje', character: DEFAULT_CHARACTER, stages: { 'w2-baas': { stars: 3, accuracy: 0.95, plays: 4 } }, clues: ['spoor'], days: ['2026-6-1'], sweets: 420, attempts: { e: '1101' } };
    const p = parseProfile(old)!;
    expect('daily' in p).toBe(false);
    expect(p).toMatchObject({ name: 'Testje', sweets: 420, clues: ['spoor'], days: ['2026-6-1'], stages: old.stages, attempts: { e: '1101' } });
    expect(parseProfile(JSON.parse(JSON.stringify(p)))).toEqual(p);
  });
  it('comes back the same after saving, and after export and import', () => {
    const p = { ...newProfile('Testje', DEFAULT_CHARACTER), daily: busy() };
    expect(parseProfile(JSON.parse(JSON.stringify(p)))!.daily).toEqual(p.daily);
    expect(importProfile(exportProfile(p))!.daily).toEqual(p.daily);
  });
  it('holds the finger gym and the village side by side', () => {
    const p = { ...newProfile('Testje', DEFAULT_CHARACTER), gym: ['kiss', 'fan'], daily: busy() };
    for (const back of [parseProfile(JSON.parse(JSON.stringify(p)))!, importProfile(exportProfile(p))!]) {
      expect(back.gym).toEqual(['kiss', 'fan']);
      expect(back.daily).toEqual(p.daily);
    }
  });
  it('damaged data never breaks a player', () => {
    const base = newProfile('Testje', DEFAULT_CHARACTER);
    for (const daily of [null, 7, 'x', [], [1]]) expect('daily' in parseProfile({ ...base, daily })!).toBe(false);
    const good = busy() as unknown as Record<string, unknown>;
    for (const key of [...Object.keys(good), 'nothing']) {
      for (const bad of [null, -3, NaN, 'constructor', [null, 5, { day: 4 }], { day: {}, letters: [], mol: 3, e: 'x', __proto__: 1 }]) {
        const d = parseDaily({ ...good, [key]: bad })!;
        expect(() => { openDay(d, '2026-9-1', all, {}, ['lantaarn', 'koor'], seeded(1)); practiceLines(all, d, seeded(1)); raceLine(all, attempts(all), d, seeded(1)); growth(d.races, 'speed'); growth(d.rights, 'right'); kartParts(d); }).not.toThrow();
        expect(d.today.offers).toHaveLength(2);
      }
    }
  });
  it('unknown people, games and buildings are left out', () => {
    const d = parseDaily({ village: { mol: { builds: ['brug', 'kasteel', 'brug', 'podium'], visits: 2 }, draak: { builds: ['brug'] } }, today: { day: '2026-7-1', offers: [{ customer: 'mol', game: 'kart' }, { customer: 'toString', game: 'lantaarn' }], customer: 'mol', stars: [3] }, me: 'toString' })!;
    expect(d.village).toEqual({ mol: { builds: ['brug'], visits: 2, last: '2026-1-1' } });
    expect(d.today).toMatchObject({ day: '', offers: [], customer: '', stars: [] });
    expect(d.me).toBe('gewoon');
  });
  it('lists have a limit', () => {
    const d = parseDaily({
      races: races(...Array(900).fill(80)), rights: races(...Array(900).fill(80)), times: { e: Array(500).fill(200), '<b>': [1] }, words: Object.fromEntries(Array.from({ length: 900 }, (_, i) => [[...String(i)].map((n) => all[+n]).join('') + 'aa', 200])),
      seen: Array.from({ length: 50 }, (_, i) => ({ day: `2026-7-${i % 28 + 1}`, letters: { e: 1 } })),
    })!;
    expect([d.races.length, d.rights.length, d.times.e!.length, Object.keys(d.times).length, Object.keys(d.words).length, d.seen.length]).toEqual([400, 400, 30, 1, 150, 4]);
  });
});
