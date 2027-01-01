import type { GameKind } from '../content/stage';
import { buildsOf, CUSTOMERS, customerOf, EXTRAS, SENTENCES, type Build, type BuildId, type Customer, type CustomerId } from '../content/village';
import { bag, deal, wordsOf, type Rng } from './lines';
import { dayNumber } from './streak';
import { fingerFor, LEFT, RIGHT, steady, type Attempts } from './typing';

/** The rules of the Bezorgronde (docs/design.md, "Every day"). Pure: the day and chance come from outside. */

export const ORDERS = 3;

/** Which earlier self to race against; `uit` is alone. */
export type Me = 'rustig' | 'gewoon' | 'snel' | 'uit';
export const ME: Record<Exclude<Me, 'uit'>, number> = { rustig: 0.9, gewoon: 1, snel: 1.05 };

export interface Offer { customer: CustomerId; game: GameKind }
export interface Today {
  day: string;
  offers: Offer[];
  /** Empty until somebody is chosen. */
  customer: CustomerId | '';
  /** Stars of each finished order, so its length is how far the day is. */
  stars: number[];
  /** What was built, when the orders were done; then it is evening. */
  build: BuildId | '';
  /** Seconds for the same line, the first and the last time. */
  line?: [number, number];
  /** A speed step that was reached today. */
  step: number;
  /** Parts of the kart in the morning. */
  kart: number;
  /** The best order, in percent, and all good letters. */
  right: number;
  letters: number;
}
/** A race that counted. `speed` in letters per minute, `right` in percent right first time. */
export interface Race { day: string; speed: number; right: number }
export interface Place { builds: BuildId[]; visits: number; last: string }
export interface Daily {
  today: Today;
  /** `days`: how many days these were used; `from`: how many of the last 20 tries were right in the morning, for letters with that many. */
  focus: { letters: string; days: number; from: Record<string, number> };
  village: Partial<Record<CustomerId, Place>>;
  races: Race[];
  /** Median of the races where it began; 0 until known. */
  start: number;
  steps: number;
  /** Finished rides, however they went. */
  rides: number;
  /** How much was right first time in each ride on a real keyboard, also in those that do not count for speed. */
  rights: Pick<Race, 'day' | 'right'>[];
  me: Me;
  /** The last race was below 92%. */
  slip: boolean;
  /** Races in a row that the ghost was first. */
  behind: number;
  /** Days still without a ghost, and races that counted since the last such pause. */
  quiet: number;
  since: number;
  /** Letters per minute in the last practice ride, until there are races. */
  pace: number;
  /** Milliseconds per letter inside words, newest last. */
  times: Record<string, number[]>;
  /** Milliseconds per letter of whole words, newest last. */
  words: Record<string, number>;
  /** Good letters per day played, today last. */
  seen: { day: string; letters: Record<string, number> }[];
}
/** What a ride tells about typing. Nothing of this goes into the play data. */
export interface Ride {
  race: boolean;
  speed: number;
  right: number;
  times: Record<string, number[]>;
  words: Record<string, number>;
  line?: [number, number];
  /** Whether the player was first; missing without a ghost. */
  won?: boolean;
}

/** More than a year of races; the rest is only needed for a short while. */
const RACES_KEPT = 400, TIMES_KEPT = 30, WORDS_KEPT = 150, DAYS_KEPT = 4;

const newToday = (day = ''): Today => ({ day, offers: [], customer: '', stars: [], build: '', step: 0, kart: 0, right: 0, letters: 0 });
export const newDaily = (): Daily => ({
  today: newToday(), focus: { letters: '', days: 0, from: {} }, village: {}, races: [], start: 0, steps: 0, rides: 0, rights: [],
  me: 'gewoon', slip: false, behind: 0, quiet: 0, since: 0, pace: 0, times: {}, words: {}, seen: [],
});

export function median(list: number[]): number {
  const sorted = [...list].sort((a, b) => a - b), half = sorted.length >> 1;
  return !sorted.length ? 0 : sorted.length % 2 ? sorted[half]! : (sorted[half - 1]! + sorted[half]!) / 2;
}
const speeds = (races: Race[]) => median(races.map((r) => r.speed));
const accuracy = (races: Race[]) => median(races.map((r) => r.right));

// Focus letters

const LAST = 20;
const rightOf = (list = '') => list.slice(-LAST).split('1').length - 1;
/** Fewer tries than this say nothing. */
const MIN_TRIES = 10, MIN_TIMES = 15, SLOW = 1.4, SELDOM = 5, DAYS_BACK = 3, DAYS_USED = 2, WEAK = 2;

/** At most one per little finger, and not all on one finger. */
function fits(chosen: string[], ch: string): boolean {
  if (chosen.includes(ch)) return false;
  const finger = fingerFor(ch), others = chosen.map(fingerFor);
  return !others.length || !(others.every((f) => f === finger) || ((finger === 'lp' || finger === 'rp') && others.includes(finger)));
}

/** At most two weak letters, and one that was hardly seen. `seen`: the days before today. */
export function focusOf(known: string, attempts: Attempts, times: Daily['times'], seen: Daily['seen'], previous = ''): string {
  const letters = [...new Set(known)].filter((c) => /[a-z]/.test(c));
  const share = (c: string) => rightOf(attempts[c]) / Math.min(LAST, attempts[c]!.length);
  const often = letters.filter((c) => (attempts[c]?.length ?? 0) >= MIN_TRIES && share(c) < 0.9).sort((a, b) => share(a) - share(b));
  const own = median(Object.values(times).flat());
  const timed = letters.filter((c) => (times[c]?.length ?? 0) >= MIN_TIMES && median(times[c]!) > own * SLOW).sort((a, b) => median(times[b]!) - median(times[a]!));
  const recent = seen.slice(-DAYS_BACK), count = (c: string) => recent.reduce((n, d) => n + (d.letters[c] ?? 0), 0);
  // The ones of last time wait, so that rare letters take turns.
  const back = recent.length < DAYS_BACK ? [] : letters.filter((c) => count(c) < SELDOM && !previous.includes(c)).sort((a, b) => count(a) - count(b));
  const chosen: string[] = [];
  const add = (list: string[], most: number) => { for (const c of list) if (chosen.length < most && fits(chosen, c)) chosen.push(c); };
  add([...often, ...timed], WEAK);
  add(back, chosen.length + 1);
  return chosen.join('');
}

// Words and lines

const ORDER = { min: 140, max: 160, little: 0.2 }, LINE = { min: 20, max: 30, little: 0.15 }, CALM = 60;
/** A race takes about this many seconds. */
const RACE_SECONDS = 75, RACE_LETTERS = [60, 160] as const, MIN_WORDS = 12, MIN_STEADY = 10;

/** The words for the first order; `longest` is for games with little room. */
export const packWords = (known: string, focus: string, longest: number, rng: Rng): string[] => deal(wordsOf(known).filter((w) => w.length <= longest), { ...ORDER, focus }, rng);

const marks = [',', '.', LEFT, RIGHT];
/** Two lines that take turns in practice. */
export function practiceLines(known: string, d: Daily, rng: Rng): [string, string] {
  const letters = known.replace(/[qxz]/g, ''), pool = wordsOf(letters);
  const slow = Object.entries(d.words).filter(([w]) => pool.includes(w)).sort(([, a], [, b]) => b - a).slice(0, MIN_WORDS * 2).map(([w]) => w);
  // On a plateau, the words that take longest. Without a word about it.
  const stuck = plateau(d.races) === 'words' && slow.length >= MIN_WORDS * 2;
  const limits = { ...LINE, focus: stuck ? '' : d.focus.letters.replace(/[qxz]/g, '') };
  const a = deal(stuck ? slow : pool, limits, rng);
  if (marks.every((m) => known.includes(m))) return [a.join(' '), SENTENCES[Math.floor(rng() * SENTENCES.length)]!];
  return [a.join(' '), deal((stuck ? slow : pool).filter((w) => !a.includes(w)), limits, rng).join(' ')];
}

const steadyLetters = (known: string, attempts: Attempts) => [...new Set(known)].filter((c) => /[a-z]/.test(c) && steady(attempts[c])).join('');
/** Ten letters that go well, and enough words to make of them. */
export const canRace = (known: string, attempts: Attempts): boolean => {
  const letters = steadyLetters(known, attempts);
  return letters.length >= MIN_STEADY && wordsOf(letters).length >= MIN_WORDS;
};
export const usualPace = (d: Daily): number => (d.races.length ? speeds(d.races.slice(-5)) : d.pace) || 48;
export const raceLength = (pace: number): number => Math.round(Math.min(RACE_LETTERS[1], Math.max(RACE_LETTERS[0], (pace * RACE_SECONDS) / 60)));
export function raceLine(known: string, attempts: Attempts, d: Daily, rng: Rng): string {
  // A few letters less is fine, to end with a whole word; the limits are not.
  const length = Math.min(RACE_LETTERS[1] - 6, raceLength(usualPace(d)));
  return deal(wordsOf(steadyLetters(known, attempts)), { min: length, max: length + 6, little: 0.2 }, rng).join(' ');
}
export const calmLine = (known: string, rng: Rng): string => deal(wordsOf(known.replace(/[qxz]/g, '')), { min: CALM, max: CALM + 8, little: 0.15 }, rng).join(' ');

// Races

export const COUNTS = 92;
const TRIALS = 2, FIVE = 5, STEP = 0.1, STEP_RIGHT = 94, FLAT = 1.03, QUIET_DAYS = 3;

/** How fast the earlier self drives, in letters per minute; 0 when there is none. */
export function ghostSpeed(d: Daily, me: Me = d.me): number {
  if (me === 'uit' || d.slip || d.quiet > 0 || d.races.length < TRIALS) return 0;
  return speeds(d.races.slice(-FIVE)) * ME[me];
}
/** After two losses the calm one is suggested. */
export const suggestCalm = (d: Daily): boolean => d.behind >= 2 && d.me !== 'rustig';

/** Ten races with the last five less than 3% above the five before: be more careful first, or practise slow words. */
export function plateau(races: Race[]): 'careful' | 'words' | undefined {
  const last = races.slice(-FIVE), before = races.slice(-2 * FIVE, -FIVE);
  if (before.length < FIVE || speeds(last) >= speeds(before) * FLAT) return undefined;
  return accuracy(last) < STEP_RIGHT ? 'careful' : 'words';
}

/** Steps of 10% above the start that the last five races are worth. */
export function stepsOf(races: Race[], start: number): number {
  const last = races.slice(-FIVE);
  if (!start || races.length < TRIALS + FIVE || accuracy(last) < STEP_RIGHT) return 0;
  return Math.max(0, Math.floor((speeds(last) / start - 1) / STEP + 1e-9));
}

/** With two rides a day: the first part on the third day, then one every three or four days. */
const FIRST_PART = 5, NEXT_PART = 7;
/** The kart grows with every ride, also with mistakes. Speed steps come on top. */
export const kartParts = (d: Daily): number => d.steps + Math.floor((d.rides + NEXT_PART - FIRST_PART) / NEXT_PART);
export const ridesToPart = (d: Daily): number => NEXT_PART - ((d.rides + NEXT_PART - FIRST_PART) % NEXT_PART);

/** Takes a ride into account. Tapping says nothing about speed. */
export function noteRide(d: Daily, r: Ride, tapped = false): void {
  d.rides++;
  if (tapped) return;
  d.rights = [...d.rights, { day: d.today.day, right: r.right }].slice(-RACES_KEPT);
  for (const [ch, list] of Object.entries(r.times)) d.times[ch] = [...(d.times[ch] ?? []), ...list].slice(-TIMES_KEPT);
  for (const [w, ms] of Object.entries(r.words)) {
    const mean = Math.round(d.words[w] ? (d.words[w] + ms) / 2 : ms);
    delete d.words[w];
    d.words[w] = mean;
  }
  d.words = Object.fromEntries(Object.entries(d.words).slice(-WORDS_KEPT));
  if (!r.race) {
    d.pace = r.speed;
    if (r.line) d.today.line = r.line;
    return;
  }
  if (r.won !== undefined) d.behind = r.won ? 0 : d.behind + 1;
  d.slip = r.right < COUNTS;
  if (d.slip) return;
  d.races.push({ day: d.today.day, speed: r.speed, right: r.right });
  d.since++;
  if (!d.start && d.races.length >= TRIALS + 3) d.start = speeds(d.races.slice(TRIALS, TRIALS + 3));
  const steps = stepsOf(d.races, d.start);
  if (steps > d.steps) d.steps = d.today.step = steps;
  // Today is over, so the days off start tomorrow.
  if (d.since >= FIVE && plateau(d.races) === 'careful') { d.quiet = QUIET_DAYS + 1; d.since = 0; }
  d.races = d.races.slice(-RACES_KEPT);
}

/** Keeps count of the letters typed on a day, in any game. */
export function noteLetters(d: Daily, day: string, keys: Record<string, { hits: number }>): void {
  if (d.seen.at(-1)?.day !== day) d.seen = [...d.seen, { day, letters: {} }].slice(-DAYS_KEPT);
  const { letters } = d.seen.at(-1)!;
  for (const [ch, k] of Object.entries(keys)) if (/^[a-z]$/.test(ch)) letters[ch] = (letters[ch] ?? 0) + k.hits;
}

// The day

/** Games for the first order: no clock, nothing to lose, all their words come from the list, and 60 to 110 letters for everybody. With the longest word that fits. */
export const PACKING: Partial<Record<GameKind, number>> = { sprong: 7, koor: 5, lantaarn: 7, sterren: 7 };

/** Somebody new, and somebody whose answer is still to come. */
function customersFor(d: Daily, rng: Rng): CustomerId[] {
  const visited = CUSTOMERS.filter((c) => d.village[c.id]).sort((a, b) => dayNumber(d.village[a.id]!.last) - dayNumber(d.village[b.id]!.last)).map((c) => c.id);
  // Who was offered yesterday and not chosen waits a day, so that there is always something else to choose.
  const fresh = CUSTOMERS.filter((c) => !d.village[c.id]).map((c) => c.id), rest = fresh.filter((c) => !d.today.offers.some((o) => o.customer === c));
  const next = bag(rest.length > 1 ? rest : fresh, rng);
  if (!fresh.length) return visited.slice(0, 2);
  return visited.length > 2 || fresh.length < 2 ? [next(), visited[0]!] : [next(), next()];
}

/** Three orders done and nothing built yet: that reward stays, also after midnight. */
const toBuild = ({ customer, stars, build }: Today): boolean => !!customer && stars.length >= ORDERS && !build;

/** Starts a new day when it is one; what was not finished is gone, without a word. `games` can be played by now. */
export function openDay(d: Daily, day: string, known: string, attempts: Attempts, games: GameKind[], rng: Rng): void {
  if (d.today.day === day || toBuild(d.today)) return;
  const before = d.today;
  const options = games.filter((g) => PACKING[g]), played = before.offers.find((o) => o.customer === before.customer)?.game;
  const nextGame = bag(options.length > 2 ? options.filter((g) => g !== played) : options, rng);
  const offers = customersFor(d, rng).map((customer) => ({ customer, game: nextGame() }));
  d.today = { ...newToday(day), offers, kart: kartParts(d) };
  if (d.quiet > 0) d.quiet--;
  const keep = d.focus.letters !== '' && d.focus.days < DAYS_USED;
  const letters = keep ? d.focus.letters : focusOf(known, attempts, d.times, d.seen.filter((x) => x.day !== day), d.focus.letters);
  d.focus = { letters, days: keep ? d.focus.days : 0, from: Object.fromEntries([...letters].filter((c) => (attempts[c]?.length ?? 0) >= LAST).map((c) => [c, rightOf(attempts[c])])) };
}

/** Somebody gets the parcels of today. */
export function choose(d: Daily, customer: CustomerId): void {
  if (!d.today.customer) d.today.customer = customer;
}

/** `right` in percent. */
export function finishOrder(d: Daily, stars: number, right: number, letters: number): void {
  const t = d.today;
  // Only a day with an order counts as played.
  if (!t.stars.length) d.focus.days++;
  t.stars.push(stars);
  t.right = Math.max(t.right, right);
  t.letters += letters;
}
export const ordersDone = (d: Daily | undefined, day: string): number => (d?.today.day === day ? d.today.stars.length : 0);

const visitsOf = (d: Daily, id: CustomerId): number => d.village[id]?.visits ?? 0;
/** Three ideas: first what solves the problem, later also what goes with any house. */
export function ideasFor(d: Daily, c: Customer): Build[] {
  const has = d.village[c.id]?.builds ?? [], left = buildsOf(c).filter((b) => !has.includes(b.id));
  // Who has everything gets one more of something small.
  return [...new Set([...left, ...EXTRAS])].slice(0, 3);
}
/** The reward of the day: then it is evening. */
export function build(d: Daily, id: BuildId): void {
  const customer = customerOf(d.today.customer);
  if (!customer || d.today.build || d.today.stars.length < ORDERS) return;
  const place = d.village[customer.id] ??= { builds: [], visits: 0, last: '' };
  place.builds = [...place.builds.filter((x) => x !== id), id];
  place.visits++;
  place.last = d.today.day;
  d.today.build = id;
}
/** What a customer says when coming back: about the last build, and the answer. Nothing on a first visit. */
export function returning(d: Daily, c: Customer): { use: string; answer: string } | undefined {
  const visits = visitsOf(d, c.id), last = d.village[c.id]?.builds.at(-1);
  if (!visits || !last) return undefined;
  return { use: buildsOf(c).find((b) => b.id === last)!.use, answer: c.stories[(visits - 1) % c.stories.length]!.answer };
}
/** The question of this evening; the visit has been counted by then. */
export const questionOf = (d: Daily, c: Customer): string => c.stories[Math.max(0, visitsOf(d, c.id) - 1) % c.stories.length]!.question;

/** One true sentence about today, the best first. */
export type Note = { kind: 'step' } | { kind: 'letter'; letter: string; from: number; to: number } | { kind: 'line'; from: number; to: number } | { kind: 'right'; right: number } | { kind: 'letters'; letters: number };
const BETTER = 2;
export function noteOf(d: Daily, attempts: Attempts, timed = true): Note {
  const { today, focus } = d;
  if (today.step) return { kind: 'step' };
  // Without twenty tries in the morning there is nothing to compare with.
  const gain = (c: string) => rightOf(attempts[c]) - (focus.from[c] ?? LAST);
  const letter = [...focus.letters].filter((c) => gain(c) >= BETTER).sort((a, b) => gain(b) - gain(a))[0];
  if (letter) return { kind: 'letter', letter, from: focus.from[letter]!, to: rightOf(attempts[letter]) };
  // Who plays without a clock hears nothing about seconds.
  if (timed && today.line && today.line[1] < today.line[0]) return { kind: 'line', from: today.line[0], to: today.line[1] };
  return today.right >= 90 ? { kind: 'right', right: today.right } : { kind: 'letters', letters: today.letters };
}

// Growth

const MIN_WEEKS = 3, WEEKS_SHOWN = 12;
export interface Week { monday: number; value: number }
/** Medians per week, Monday first, oldest first; empty until there are three. */
export function growth<K extends 'speed' | 'right'>(rides: ({ day: string } & Record<K, number>)[], what: K): Week[] {
  const weeks = new Map<number, number[]>();
  for (const r of rides) {
    // Day 0 was a Thursday.
    const monday = Math.floor((dayNumber(r.day) + 3) / 7) * 7 - 3;
    weeks.set(monday, [...(weeks.get(monday) ?? []), r[what]]);
  }
  return weeks.size < MIN_WEEKS ? [] : [...weeks].sort(([a], [b]) => a - b).slice(-WEEKS_SHOWN).map(([monday, list]) => ({ monday, value: Math.round(median(list)) }));
}

// Saves

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (typeof v === 'object' && v !== null && !Array.isArray(v) ? v as Obj : {});
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const num = (v: unknown, max: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(0, v)) : 0);
const whole = (v: unknown, max: number): number => Math.floor(num(v, max));
const day = (v: unknown): string => (typeof v === 'string' && /^\d{4}-\d{1,2}-\d{1,2}$/.test(v) ? v : '');
/** Entries whose key is as it should be; `limit` keeps the newest. */
const pick = <T>(v: unknown, key: RegExp, limit: number, read: (x: unknown) => T): Record<string, T> => Object.fromEntries(Object.entries(obj(v)).filter(([k]) => key.test(k)).slice(-limit).map(([k, x]) => [k, read(x)]));
const LETTER = /^[a-z]$/, FAST = 2000, MANY = 1e6;

/** Rebuilds the state from untrusted data. Undefined when there is none: that player has not been to the village yet. */
export function parseDaily(raw: unknown): Daily | undefined {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return undefined;
  const r = raw as Obj, now = obj(r.today), focus = obj(r.focus);
  const village: Daily['village'] = {};
  for (const c of CUSTOMERS) {
    const place = obj(obj(r.village)[c.id]), builds = buildsOf(c).map((b) => b.id);
    const has = [...new Set(list(place.builds))].filter((b): b is BuildId => builds.includes(b as BuildId));
    if (has.length) village[c.id] = { builds: has, visits: Math.max(1, whole(place.visits, MANY)), last: day(place.last) || '2026-1-1' };
  }
  const offers = list(now.offers).flatMap((o): Offer[] => {
    const customer = customerOf(String(obj(o).customer)), game = String(obj(o).game);
    return customer && Object.hasOwn(PACKING, game) ? [{ customer: customer.id, game: game as GameKind }] : [];
  }).slice(0, 2);
  const chosen = offers.find((o) => o.customer === now.customer)?.customer ?? '';
  const stars = chosen ? list(now.stars).slice(0, ORDERS).map((n) => whole(n, 3)) : [];
  const line = list(now.line).map((n) => whole(n, MANY));
  const built = chosen && stars.length === ORDERS ? village[chosen]?.builds.find((b) => b === now.build) ?? '' : '';
  const today: Today = {
    // Without somebody to choose from, the day starts again.
    day: offers.length ? day(now.day) : '', offers, customer: chosen, stars, build: built, ...(line.length === 2 && { line: line as [number, number] }),
    step: whole(now.step, 100), kart: whole(now.kart, MANY), right: whole(now.right, 100), letters: whole(now.letters, MANY),
  };
  const letters = [...new Set(typeof focus.letters === 'string' ? focus.letters : '')].filter((c) => LETTER.test(c)).slice(0, WEAK + 1).join('');
  return {
    today, village, focus: { letters, days: whole(focus.days, DAYS_USED), from: pick(focus.from, LETTER, 26, (x) => whole(x, LAST)) },
    races: list(r.races).flatMap((x): Race[] => {
      const race = obj(x), on = day(race.day), speed = num(race.speed, FAST);
      return on && speed ? [{ day: on, speed, right: num(race.right, 100) }] : [];
    }).slice(-RACES_KEPT),
    start: num(r.start, FAST), steps: whole(r.steps, 100), rides: whole(r.rides, MANY),
    rights: list(r.rights).flatMap((x) => (day(obj(x).day) ? [{ day: day(obj(x).day), right: num(obj(x).right, 100) }] : [])).slice(-RACES_KEPT),
    me: r.me === 'uit' || Object.hasOwn(ME, String(r.me)) ? r.me as Me : 'gewoon', slip: r.slip === true, behind: whole(r.behind, MANY),
    quiet: whole(r.quiet, QUIET_DAYS + 1), since: whole(r.since, MANY), pace: num(r.pace, FAST),
    times: pick(r.times, LETTER, 26, (x) => list(x).map((n) => whole(n, 5000)).filter((n) => n > 0).slice(-TIMES_KEPT)),
    words: pick(r.words, /^[a-z]{2,12}$/, WORDS_KEPT, (x) => whole(x, 5000)),
    seen: list(r.seen).flatMap((x) => (day(obj(x).day) ? [{ day: day(obj(x).day), letters: pick(obj(x).letters, LETTER, 26, (n) => whole(n, MANY)) }] : [])).slice(-DAYS_KEPT),
  };
}
