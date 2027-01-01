export type Finger = 'lp' | 'lr' | 'lm' | 'li' | 'ri' | 'rm' | 'rr' | 'rp' | 'th';

export const ROWS = ['qwertyuiop', 'asdfghjkl;', 'zxcvbnm,.'] as const;

/** The two Shift keys, as one character each, like every other key in saves and play data. */
export const LEFT = '‹', RIGHT = '›';
export const isShift = (ch: string): boolean => ch === LEFT || ch === RIGHT;
export const isCapital = (ch: string): boolean => /^[A-Z]$/.test(ch);
/** Shift goes with the hand that does not type the letter. */
export const shiftFor = (ch: string): string => (fingerFor(ch).startsWith('l') ? RIGHT : LEFT);
/** How much work a text is: a capital takes two keys. */
export const effort = (text: string): number => text.length + [...text].filter(isCapital).length;

const FINGER_KEYS: Record<Finger, string> = {
  lp: 'qaz‹', lr: 'wsx', lm: 'edc', li: 'rfvtgb',
  ri: 'yhnujm', rm: 'ik,', rr: 'ol.', rp: 'p;›', th: ' ',
};

export function fingerFor(ch: string): Finger {
  for (const [finger, keys] of Object.entries(FINGER_KEYS)) {
    if (keys.includes(ch.toLowerCase())) return finger as Finger;
  }
  return 'rp';
}

/** The key that has to be pressed. Words keep their capitals; whether Shift was right is for `GameApi.shift`. */
const keyOf = (word: TypedWord): string => word.next.toLowerCase();

/** A word on screen that the player is part-way through typing. */
export class TypedWord {
  pos = 0;
  constructor(readonly text: string) {}
  get next(): string { return this.text[this.pos] ?? ''; }
  get done(): boolean { return this.pos >= this.text.length; }
  /** Advances and returns true when `ch` is the next letter. */
  type(ch: string): boolean {
    if (this.done || ch !== this.next.toLowerCase()) return false;
    this.pos++;
    return true;
  }
}

/**
 * Chooses which on-screen word a key press belongs to. A word that was already
 * started keeps the focus; otherwise the first match wins, so callers sort by urgency.
 */
export function chooseTarget<T extends { word: TypedWord }>(targets: T[], ch: string): T | undefined {
  const started = targets.find((t) => t.word.pos > 0);
  if (started) return keyOf(started.word) === ch ? started : undefined;
  return targets.find((t) => keyOf(t.word) === ch);
}

/** The word the player should type now: the started one, or the most urgent. */
export function suggested<T extends { word: TypedWord }>(targets: T[]): T | undefined {
  return targets.find((t) => t.word.pos > 0) ?? targets[0];
}

/** The latest attempts per letter, oldest first: "1" right, "0" wrong. */
export type Attempts = Record<string, string>;
export const ATTEMPTS_KEPT = 30;

const share = (list: string) => list.split('1').length - 1;
/** Judged on recent tries only, so a hard start never counts against a child for long. */
export const masters = (list = '') => list.length >= ATTEMPTS_KEPT && share(list) >= 28;

/** Eighteen of the last twenty tries were right. */
export function steady(list = ''): boolean {
  const last = list.slice(-20);
  return last.length === 20 && share(last) >= 18;
}

/**
 * How long to wait before lighting up a key: at once while learning, later once the letter
 * goes well, so that it is remembered instead of looked up.
 */
export function hintDelay(list = ''): number {
  if (masters(list)) return 2500;
  return steady(list) ? 1500 : 0;
}

export type KeyStats = Record<string, { hits: number; misses: number }>;

export function missRate(stats: KeyStats, ch: string): number {
  const s = stats[ch];
  // Smoothed, so that one early mistake does not dominate.
  return s ? s.misses / (s.hits + s.misses + 5) : 0;
}

/** Endless words, leaning towards letters the player often gets wrong. */
export function wordPicker(words: string[], stats: KeyStats, rng: () => number = Math.random): () => string {
  const letters = words.join('');
  const times = (c: string) => letters.split(c).length - 1;
  const average = letters.length / new Set(letters).size;
  // Letters that are rare in the list (J, F) get extra turns, so every finger keeps practising.
  const rarity = (w: string) => Math.max(...[...w].map((c) => Math.min(4, Math.max(1, average / times(c)))));
  const weights = words.map((w) => {
    // Words that lean on one finger ("kaas") come up less, also when that finger makes mistakes.
    if (w.length > 2 && [...w].some((c) => (w.split(c).length - 1) / w.length >= 0.4)) return 0.35;
    return rarity(w) * (1 + 5 * Math.max(...[...w].map((c) => missRate(stats, c))));
  });
  const recent: string[] = [];
  // Tiny lists get no memory, otherwise two letters would simply alternate.
  const memory = Math.min(4, Math.floor(words.length / 3));
  return () => {
    const options = words.map((w, i) => ({ w, weight: recent.includes(w) ? 0 : weights[i]! }));
    let roll = rng() * options.reduce((sum, o) => sum + o.weight, 0);
    const pick = options.find((o) => o.weight > 0 && (roll -= o.weight) <= 0) ?? options.find((o) => o.weight > 0)!;
    recent.push(pick.w);
    if (recent.length > memory) recent.shift();
    return pick.w;
  };
}

/** Stars reward accuracy, never speed: good technique first. */
export function starsFor(won: boolean, accuracy: number): number {
  if (!won) return 0;
  return accuracy >= 0.95 ? 3 : accuracy >= 0.85 ? 2 : 1;
}
