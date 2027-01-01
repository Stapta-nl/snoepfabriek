import { t } from '../content/nl';
import { CUSTOMERS } from '../content/village';
import { sound } from '../core/audio';
import { TypedWord } from '../core/typing';
import { heroMarkup } from '../ui/character';
import { markup, s, set, wordLabel } from '../ui/dom';
import { customerMarkup, houseMarkup, kartMarkup, parcelMarkup } from '../ui/village';
import { nudged } from './choices';
import { jolt, say, zoom } from './fx';
import { H, W, type Game, type GameApi } from './types';

/** How far the kart goes for one letter, and where it is on the screen. */
const STEP = 24, AT = 330, ROAD = 276;
/** Seconds to rest between two lines, and when practice has been long enough; at least one line comes back. */
const REST = 5, ENOUGH = 100, PAIRS = 4;
/** A longer wait is a pause, and does not count. */
const PAUSE = 5;
/** Milliseconds before a key lights up; reading ahead comes first here. */
const HINT = 2500;
const SIZE = 48, TOP = 416;
/** Room that a letter takes, as part of the size of the text. */
const WIDE = 0.6;

/** The line in rows that fit, each with the space at its end. There are always two words to read ahead: here or in the next row. */
function rowsOf(line: string, most: number): { from: number; text: string }[] {
  const rows: { from: number; text: string }[] = [];
  let from = 0, text = '';
  for (const word of line.match(/\S+ ?/g) ?? []) {
    if (text && text.length + word.trimEnd().length > most) { rows.push({ from, text }); from += text.length; text = ''; }
    text += word;
  }
  return [...rows, { from, text }];
}

/** Deliver parcels: lines of words with spaces drive the kart. In practice there is a stop after every line; in a race your own earlier ride drives along. */
export function rit(api: GameApi): Game {
  const { kind, lines: given, customer, ghost: self, kart } = api.stage.ride!;
  const race = kind === 'race', practice = kind === 'practice';
  const lines = practice ? Array.from({ length: PAIRS * 2 }, (_, i) => given[i % 2]!) : given.slice(0, 1);
  const ghost = race && self && api.timed ? self : undefined;
  /** Every stop, in letters from the start. */
  const stops = lines.map((_, i) => lines.slice(0, i + 1).join('').length);
  const all = stops.at(-1)!;

  const hero = heroMarkup(api.profile.character);
  const me = s('g', {}, s('g', { class: 'kart-body' }, markup(kartMarkup(kart, hero))));
  /** The ghost drives with the outer group, and cheers with the inner one. */
  const cheering = s('g', {}, markup(kartMarkup(kart, hero)), ghost ? s('text', { x: -4, y: -106, 'font-size': 24, class: 'ghost-name' }, ghost.name) : null);
  const other = s('g', { class: 'ghost' }, cheering);
  const belt = s('path', { class: 'belt', d: Array.from({ length: 40 }, (_, i) => `M${i * 90 - 900} ${ROAD + 52}h44`).join('') });
  const hills = s('path', { class: 'hill far-hill', d: Array.from({ length: 9 }, (_, i) => `${i ? '' : 'M-1000 400V230'}q100-90 200-20t200 20`).join('') + 'V400Z' });
  const houses = s('g', {}, ...Array.from({ length: 11 }, (_, i) => s('g', { transform: `translate(${i * 260 - 780} ${ROAD - 6}) scale(.92)` },
    // The row repeats after three houses, so that it can roll on for ever.
    i % 3 === 2 ? markup('<path d="M-9 0V-60H9V0Z" fill="#8a5230" stroke="#2a1430" stroke-width="4"/><circle cy="-92" r="46" fill="#5cc26a" stroke="#2a1430" stroke-width="4"/><path d="M-70 0q6-26 26-20q14-18 30 0q14-4 14 20Z" fill="#35a06a" stroke="#2a1430" stroke-width="4"/>') : markup(houseMarkup(CUSTOMERS[i % 3 * 5]!.id)))));
  // In practice somebody else waits at every stop; the last one is who ordered.
  const waiting = [...CUSTOMERS.filter((c) => c.id !== customer).slice(0, lines.length - 1).map((c) => c.id), customer];
  const people = lines.map((_, i) => s('g', { class: 'waiting' }, markup(customerMarkup(waiting[i]!))));
  const stands = people.map((p, i) => s('g', { transform: `translate(${stops[i]! * STEP + 130} ${ROAD + 2}) scale(.95)` },
    markup(`<path d="M78 48V-74" stroke="#2a1430" stroke-width="7"/><path d="M58-106H116V-66H58Z" fill="#ffd23f" stroke="#2a1430" stroke-width="4" stroke-linejoin="round"/><g transform="translate(87 -73) scale(.52)">${parcelMarkup('#b9774a')}</g>`), p));
  const places = s('g', {}, ...stands);
  const bubble = s('text', { x: 500, y: 84, class: 'big bubble-text', 'font-size': 36 });
  /** Where the line with the dots begins, and how long it is. */
  let start = 200, long = 600;
  const way = s('rect', { y: 14, height: 10, rx: 5, class: 'track' });
  const spot = (r: number, fill: string) => s('circle', { cy: 19, r, fill, stroke: '#fff', 'stroke-width': 2 });
  const mine = spot(12, '#ff4f79'), theirs = spot(9, '#a9c7ff');
  // How many stops there will be depends on the time, so practice shows what has been delivered instead.
  const track = s('g', {}, ...(practice ? [] : [way, ghost ? theirs : null, mine]));
  const words = s('g');
  const el = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'field ride' }, hills, houses, s('rect', { x: -1400, y: ROAD, width: 3800, height: 900, class: 'hill far-hill' }), s('rect', { x: -1400, y: ROAD - 6, width: 3800, height: 116, class: 'road' }), belt, places, ghost ? other : null, me, track, bubble, words);

  let at = 0, word = new TypedWord(lines[0]!), rest = 0, over = false, shown = 0;
  /** How far the ghost is, and where it is drawn on its way there. It never goes back. */
  let ahead = 0, chased = 0;
  /** Seconds and keys that count, for the whole ride and for this line; and since the last good key. */
  let time = 0, keys = 0, lineTime = 0, wait = 0, going = false;
  let wrong = false, letters = 0, right = 0, lineLetters = 0, lineRight = 0;
  const done: { time: number; right: number }[] = [];
  const times: Record<string, number[]> = {}, slow: Record<string, number> = {};
  /** The word so far: milliseconds and letters, as long as nothing came in between. */
  let run = { text: '', ms: 0, ok: true };
  let middle = 500, width = 900, size = SIZE, top = TOP, narrow = false;
  let row: { from: number; to: number; label: ReturnType<typeof wordLabel> } | undefined;

  function draw(): void {
    const line = word.text, rows = rowsOf(line, Math.floor((width - size) / (size * WIDE)));
    const i = Math.max(0, rows.findLastIndex((r) => r.from <= word.pos)), now = rows[i]!, next = rows[i + 1];
    const label = wordLabel(now.text, middle, top, size);
    label.update(word.pos - now.from);
    row = { from: now.from, to: now.from + now.text.length, label };
    words.replaceChildren(s('g', { class: 'now' }, s('rect', { class: rest ? 'plate waiting' : 'plate', x: middle - width / 2, y: top - size * 1.05, width, height: size * (next ? 2.6 : 1.5), rx: size * 0.5 }), label.el),
      ...(next ? [s('text', { class: 'later', x: middle, y: top + size * 1.15, 'font-size': size * 0.82 }, next.text)] : []));
  }
  /** The first time through a line is for finding the letters, so then the help comes as in any other game. */
  const ask = () => api.expect(word.next, false, race || at > 1 ? HINT : undefined);
  const tell = (text: string) => say(bubble, text, narrow ? width : Infinity);

  function good(ch: string): void {
    api.hit(ch);
    const counts = going && wait <= PAUSE, letter = /[a-z]/.test(ch);
    if (counts) { time += wait; lineTime += wait; keys++; }
    if (letter) {
      letters++;
      lineLetters++;
      if (!wrong) { right++; lineRight++; }
      if (!run.text) run.ok = true;
      else if (!counts) run.ok = false;
      else {
        run.ms += wait * 1000;
        if (!wrong) (times[ch] ??= []).push(Math.round(wait * 1000));
      }
      run.text += ch;
    }
    if (!letter || word.done) {
      if (run.ok && run.text.length > 2) slow[run.text] = Math.round(run.ms / (run.text.length - 1));
      run = { text: '', ms: 0, ok: true };
    }
    wait = 0;
    wrong = false;
    going = true;
  }

  function stop(): void {
    done.push({ time: lineTime, right: lineRight / Math.max(1, lineLetters) });
    people[at]!.classList.add('greet');
    if (practice) track.append(markup(parcelMarkup(['#ff8a3d', '#4aa8ff', '#a77bff'][at % 3]), { transform: `translate(${500 + (at - (PAIRS * 2 - 1) / 2) * 44} 42) scale(.55)` }));
    sound.power();
    if (!practice || at === lines.length - 1 || (at > 1 && time > ENOUGH)) return arrive();
    at++;
    word = new TypedWord(lines[at]!);
    rest = REST;
    going = false;
    lineTime = lineLetters = lineRight = 0;
    tell(t.daily.thanks[(at - 1) % t.daily.thanks.length]!);
    draw();
    api.expect('');
  }

  function arrive(): void {
    over = true;
    words.replaceChildren();
    const percent = Math.round((right / Math.max(1, letters)) * 1000) / 10, speed = time > 0 ? Math.round((keys / time) * 600) / 10 : 0;
    // What was on the screen decides, also when the ghost had to wait after a pause.
    const won = ghost && ahead < all;
    tell(ghost ? (won ? t.daily.ahead : t.daily.behind) : t.daily.arrived);
    if (ghost) cheering.classList.add('greet');
    // Whichever line got faster the most, as long as it was typed as well as the first time.
    const pairs = [0, 1].map((i) => [done[i], done.filter((_, n) => n % 2 === i).at(-1)] as const)
      .filter((x): x is readonly [typeof done[0], typeof done[0]] => !!x[0] && !!x[1] && x[1].right >= x[0].right && x[1].time <= x[0].time * 0.95 && Math.round(x[1].time) < Math.round(x[0].time))
      .sort((a, b) => a[1].time / a[0].time - b[1].time / b[0].time)[0];
    api.keepRide({
      race, speed, right: percent, times, words: slow,
      ...(practice && api.timed && pairs && { line: [Math.round(pairs[0].time), Math.round(pairs[1].time)] as [number, number] }), ...(ghost && { won }),
    });
    api.finish(true, [], { right: percent, speed: Math.round(speed), ...(ghost && { ahead: won ? 1 : 0 }) });
  }

  set(way, { x: start, width: long });
  tell(race ? t.daily.raceStart : practice ? t.daily.practiceStart : t.daily.calmStart);
  draw();
  ask();

  return {
    el,
    linger: 2.6,
    fit(aspect) {
      const see = zoom(el, aspect, 190, 120, 400, 400, 0.55);
      narrow = !!aspect;
      middle = see.middle;
      width = Math.min(960, see.right - see.left - (narrow ? 16 : 40));
      size = narrow ? Math.max(30, Math.min(44, width / 12)) : SIZE;
      top = narrow ? see.bottom - size * 1.75 : TOP;
      long = Math.min(600, width - 30);
      start = middle - long / 2;
      set(way, { x: start, width: long });
      set(track, { transform: practice ? `translate(${middle - 500} ${see.top + 6})` : `translate(0 ${see.top + 6})` });
      set(bubble, { x: middle, y: narrow ? see.top + 74 : 84, 'font-size': narrow ? 27 : 36 });
      tell(bubble.getAttribute('data-text')!);
      draw();
    },
    key(ch) {
      if (over || rest > 0) return;
      // A space too many or a forgotten one only gives a nudge.
      if (nudged(api, word, ch)) return jolt(words, 'shake');
      if (word.next.toLowerCase() !== ch) { wrong = true; return api.miss(word.next, ch); }
      if (!api.shift(word.next)) return jolt(words, 'shake');
      if (!going) tell('');
      word.type(ch);
      good(ch);
      jolt(me.firstElementChild!, 'push');
      if (word.done) return stop();
      row!.label.update(word.pos - row!.from);
      if (word.pos >= row!.to) draw();
      ask();
    },
    tick(dt) {
      if (rest > 0) {
        rest = Math.max(0, rest - dt);
        if (!rest) { tell(t.daily.goOn); draw(); ask(); }
      } else if (going && !over) wait += dt;
      const driven = (at ? stops[at - 1]! : 0) + word.pos;
      shown += (driven - shown) * Math.min(1, dt * 7);
      set(me, { transform: `translate(${AT} ${ROAD + 24}) scale(1.05)` });
      const x = shown * STEP;
      set(belt, { transform: `translate(${-(x % 90)} 0)` });
      set(houses, { transform: `translate(${-((x * 0.6) % 780)} 0)` });
      set(hills, { transform: `translate(${-((x * 0.15) % 400)} 0)` });
      set(places, { transform: `translate(${AT - x} 0)` });
      set(mine, { cx: start + (shown / all) * long });
      if (!ghost) return;
      // It starts with the first letter. In a pause it stands still, until the time that counts has caught up. At the end it drives on to the finish.
      const clock = time + Math.min(wait, PAUSE), pace = ghost.speed / 60;
      ahead = Math.min(all, over ? ahead + pace * dt : Math.max(ahead, pace * clock));
      chased += (ahead - chased) * Math.min(1, dt * 7);
      set(other, { transform: `translate(${AT + (chased - shown) * STEP} ${ROAD - 26}) scale(.92)` });
      set(theirs, { cx: start + (chased / all) * long });
    },
  };
}
