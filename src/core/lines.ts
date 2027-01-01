import { COMMON } from '../content/village';
import { fingerFor, ROWS, type Finger } from './typing';

/** Words and lines for the Bezorgronde that are kind to weak fingers. Pure: chance comes in as `rng`. */
export type Rng = () => number;

const isLittle = (f: Finger) => f === 'lp' || f === 'rp';
const isWeak = (f: Finger) => isLittle(f) || f === 'lr' || f === 'rr';
const rowOf = (ch: string) => ROWS.findIndex((r) => r.includes(ch));
export const lettersIn = (text: string): string => text.toLowerCase().replace(/[^a-z]/g, '');
const shareOf = (letters: string, is: (ch: string) => boolean): number => (letters ? [...letters].filter(is).length / letters.length : 0);

/** No word with 40% little fingers, no three ring or little fingers in a row, and no finger that jumps two rows. */
export function friendly(word: string): boolean {
  const fingers = [...word].map(fingerFor);
  return fingers.filter(isLittle).length / word.length < 0.4
    && !fingers.some((_, i) => i > 1 && fingers.slice(i - 2, i + 1).every(isWeak))
    && !fingers.some((f, i) => i > 0 && f === fingers[i - 1] && Math.abs(rowOf(word[i]!) - rowOf(word[i - 1]!)) === 2);
}

/** Common words of these letters only. */
export const wordsOf = (letters: string, list: readonly string[] = COMMON): string[] => list.filter((w) => friendly(w) && [...w].every((c) => letters.includes(c)));

/** Everything in random order. Nothing comes back before the rest had a turn, and never twice in a row. */
export function bag<T>(items: readonly T[], rng: Rng): () => T {
  let left: T[] = [], last: T | undefined;
  return () => {
    const fresh = !left.length;
    if (fresh) left = [...items];
    let i = Math.floor(rng() * left.length);
    if (fresh && left.length > 1 && left[i] === last) i = (i + 1) % left.length;
    last = left[i]!;
    left[i] = left.at(-1)!;
    left.pop();
    return last;
  };
}

export interface Limits {
  /** Letters, spaces not counted. */
  min: number;
  max: number;
  /** Most that one little finger may type, as a share. */
  little: number;
  /** Letters to lean on, the most important first. */
  focus?: string;
}
/** Of all letters, for the focus letters together; and how many words may have one. */
export const FOCUS_SHARE = [0.25, 0.3] as const, FOCUS_WORDS = 0.5;
const MAX_Q = 3, AVERAGE = [4, 5] as const, TRIES = 250;

const outside = (x: number, [low, high]: readonly [number, number]) => Math.max(0, low - x, x - high);

/** Whether a list of words keeps to all limits. */
export function fair(words: string[], { min, max, little, focus = '' }: Limits): boolean {
  const all = words.join(''), inFocus = (ch: string) => focus.includes(ch);
  return all.length >= min && all.length <= max
    && (['lp', 'rp'] as const).every((f) => shareOf(all, (ch) => fingerFor(ch) === f) <= little)
    && all.split('q').length - 1 <= MAX_Q
    && shareOf(all, inFocus) <= FOCUS_SHARE[1] && words.filter((w) => [...w].some(inFocus)).length <= words.length * FOCUS_WORDS;
}

/** Words that together have the right length, keep to the limits and lean on the focus letters. Fewer focus letters when it cannot be done. */
export function deal(pool: readonly string[], limits: Limits, rng: Rng): string[] {
  const { min, max, focus = '' } = limits;
  const leans = (w: string) => [...w].some((c) => focus.includes(c));
  const dense = (w: string) => shareOf(w, (c) => focus.includes(c));
  const lean = pool.filter(leans).sort((a, b) => dense(b) - dense(a)), plain = pool.filter((w) => !leans(w));
  let best: string[] = [], cost = Infinity;
  for (let i = 0; i < TRIES && cost > 0 && plain.length; i++) {
    // Words with many focus letters get more turns, or half of the words would not be enough.
    const nextLean = bag(lean.slice(0, Math.max(8, Math.ceil(lean.length * rng()))), rng), nextPlain = bag(plain, rng), part = lean.length ? rng() * FOCUS_WORDS : 0;
    const words: string[] = [];
    let letters = 0, leaned = 0;
    for (let n = 0; letters < min && n < max; n++) {
      const wanted = leaned + 1 <= (words.length + 1) * part;
      const w = wanted ? nextLean() : nextPlain();
      if (letters + w.length > max || w === words.at(-1)) continue;
      words.push(w);
      letters += w.length;
      if (wanted) leaned++;
    }
    if (!fair(words, limits)) continue;
    const c = (lean.length ? outside(shareOf(words.join(''), (ch) => focus.includes(ch)), FOCUS_SHARE) * 10 : 0) + outside(letters / words.length, AVERAGE);
    if (c < cost) { best = words; cost = c; }
  }
  if (best.length) return best;
  if (focus) return deal(pool, { ...limits, focus: focus.slice(0, -1) }, rng);
  // Nothing keeps to the limits, because there are very few words: then at least no little fingers.
  const easy = pool.filter((w) => ![...w].some((c) => isLittle(fingerFor(c)))), next = bag(easy.length ? easy : pool, rng), words = [next()];
  while (words.join('').length < min) words.push(next());
  return words;
}
