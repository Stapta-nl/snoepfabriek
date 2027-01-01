import { ANIMALS } from '../content/animals';
import { t } from '../content/nl';
import { freePlay } from '../content/stage';
import { sound } from '../core/audio';
import { TypedWord } from '../core/typing';
import { animalMarkup } from '../ui/animals';
import { behind } from '../ui/backdrops';
import { heroMarkup } from '../ui/character';
import { markup, s, set, wordLabel } from '../ui/dom';
import { Choices, clash, near, type Option } from './choices';
import { cover, floatText, jolt, moveTo, shuffled, zoom } from './fx';
import { H, W, type Game, type GameApi } from './types';

const END = 50, PLATES = 3;
/** From where to where: a rainbow goes up, a slide goes down. */
export const JUMPS: Record<number, number> = { 8: 13, 17: 24, 28: 33, 37: 44, 12: 9, 23: 18, 32: 29, 43: 38 };
const SLEEPERS = [5, 11, 15, 21, 26, 31, 36, 41, 47];
/** Animals woken for the prize. */
const PLANNER = 6;
/** Seconds without a key before the best word is suggested. */
const PATIENCE = 5;
const COLORS = ['#ffd23f', '#35d6b5', '#ff8fb3'];

/** Five rows of ten that go back and forth, from the bottom to the top. */
const spot = (n: number): [x: number, y: number] => {
  if (n < 1) return [200, 348];
  const row = Math.floor((n - 1) / 10), step = (n - 1) % 10;
  return [row % 2 ? 761 - step * 58 : 239 + step * 58, 342 - row * 66];
};

interface Plate extends Option { color: string }

/** A board game: the length of the word is the dice, and the player picks it. No clock, no losing. */
export function bord(api: GameApi): Game {
  const board = s('g');
  for (const [from, to] of Object.entries(JUMPS).map(([a, b]) => [Number(a), b] as const)) {
    const [[x1, y1], [x2, y2]] = [spot(from), spot(to)];
    const path = (dx: number) => `M${x1 + dx} ${y1}Q${x1 + dx + 26} ${(y1 + y2) / 2} ${x2 + dx} ${y2}`;
    board.append(...(to > from ? ['#ff4f79', '#ffd23f', '#4aa8ff'].map((stroke, i) => s('path', { d: path(i * 7 - 7), stroke, 'stroke-width': 7, fill: 'none' }))
      : [s('path', { d: path(0), stroke: '#a77bff', 'stroke-width': 20, fill: 'none' }), s('path', { d: path(0), stroke: '#d9c7ff', 'stroke-width': 9, fill: 'none' })]));
  }
  for (let n = 1; n <= END; n++) {
    const [x, y] = spot(n), up = JUMPS[n] && JUMPS[n]! > n;
    board.append(markup(`<path d="M-25 8Q-28-8-14-10Q-8-20 4-15Q20-18 21-4Q30 8 18 13H-16Q-24 14-25 8Z" fill="${n === END ? '#ffd23f' : up ? '#bfe3ff' : JUMPS[n] ? '#d9c7ff' : '#fff'}"/>`, { transform: `translate(${x} ${y})` }));
  }
  board.append(s('text', { x: 761, y: 74, 'font-size': 46 }, '🏰'));

  const marks = s('g'), zoo = s('g'), plates = s('g');
  const sleepers = new Map(shuffled(ANIMALS).concat(shuffled(ANIMALS)).slice(0, SLEEPERS.length).map((a, i) => {
    const n = SLEEPERS[i]!, box = s('g', { class: 'hopper' }, markup(animalMarkup(a), { transform: 'translate(0 -14) scale(.42)' }), s('text', { x: 20, y: -26, 'font-size': 17 }, '💤'));
    moveTo(box, ...spot(n));
    zoo.append(box);
    return [n, box] as const;
  }));
  const body = s('g', {}, markup(heroMarkup(api.profile.character), { transform: 'translate(0 -24) scale(.52)' }));
  const hero = s('g', { class: 'hopper' }, body);
  const count = s('text', { x: 40, y: 48, class: 'big left', 'font-size': 32 });
  const backdrop = behind('wolken', 420);
  const el = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'field clouds' }, backdrop, board, marks, zoo, hero, plates, count);

  const choices = new Choices<Plate>(api);
  const fresh = freePlay(api.stage) ? '' : 'vpbc';
  /** Animals that were woken walk behind the hero, over the clouds that came before. */
  const parade: SVGGElement[] = [], trail = [0];
  let at = 0, turns = 0, idle = 0, shown = false, over = false;

  function walk(): void {
    const now = Math.min(END, at + (choices.items.find((x) => x.word.pos > 0)?.word.pos ?? 0));
    const from = trail.indexOf(now);
    if (from >= 0) trail.length = from;
    trail.push(now);
    moveTo(hero, ...spot(now));
    parade.forEach((x, i) => moveTo(x, ...spot(trail[Math.max(0, trail.length - 2 - i)]!)));
  }

  const landing = (o: Plate) => Math.min(END, at + o.word.text.length);

  /** The place where a word ends, in the colour of its plate. */
  function mark(list: Plate[]): void {
    marks.replaceChildren(...list.map((o) => { const [cx, cy] = spot(landing(o)); return s('ellipse', { cx, cy, rx: 31, ry: 22, class: 'landing', stroke: o.color }); }));
  }

  function offer(): void {
    const words: string[] = [];
    for (let tries = 0; words.length < PLATES && tries < 600; tries++) {
      const w = api.nextWord();
      if (words.includes(w)) continue;
      // At least two of the three practise a letter of this world.
      if (words.length < 2 && fresh && ![...w].some((c) => fresh.includes(c)) && tries < 400) continue;
      if (words.some((o) => o.length === w.length) && tries < 200) continue;
      if (words.some((o) => near(o[0]!, w[0]!)) && tries < 300) continue;
      if (words.some((o) => clash(o, w)) && tries < 250) continue;
      if (words.some((o) => o[0] === w[0]) && tries < 500) continue;
      words.push(w);
    }
    plates.replaceChildren();
    idle = 0;
    shown = false;
    choices.secret = true;
    choices.set(words.map((text, i): Plate => {
      const label = wordLabel(text, -12, 12, text.length > 6 ? 32 : 34);
      const el = s('g', { class: 'jar' }, s('rect', { x: -94, y: -30, width: 188, height: 62, rx: 24, class: 'plate' }), label.el,
        s('circle', { cx: 76, cy: -22, r: 19, fill: COLORS[i], stroke: '#2a1430', 'stroke-width': 4 }), s('text', { x: 76, y: -14, 'font-size': 23 }, String(text.length)));
      plates.append(s('g', { transform: `translate(${300 + i * 200} 446)` }, el));
      return { word: new TypedWord(text), el, update: label.update, color: COLORS[i]! };
    }));
    mark(choices.items);
    walk();
  }

  const wakes = (n: number) => sleepers.has(n) || sleepers.has(JUMPS[n] ?? 0);

  /** Suggests the best word: one that wakes an animal, or else the smallest step. */
  function help(): void {
    shown = true;
    const sorted = [...choices.items].sort((a, b) => a.word.text.length - b.word.text.length);
    const best = sorted.find((o) => wakes(landing(o))) ?? sorted[0]!;
    choices.items = [best, ...choices.items.filter((x) => x !== best)];
    choices.secret = false;
    choices.refresh();
  }

  function wake(n: number): void {
    const animal = sleepers.get(n);
    if (!animal) return;
    sleepers.delete(n);
    animal.lastElementChild!.remove();
    jolt(animal.firstElementChild!.firstElementChild!, 'pulse-once');
    parade.push(animal);
    sound.power();
    floatText(el, t.boardWake, ...spot(n));
    tell();
  }
  const tell = () => { count.textContent = `🐾 ${parade.length}`; };

  function arrive(): void {
    over = true;
    choices.set([]);
    plates.replaceChildren();
    marks.replaceChildren();
    jolt(body, 'leap');
    floatText(el, t.boardDone, 500, 250);
    api.finish(true, parade.length >= PLANNER ? ['planner'] : [], { animals: parade.length, turns, switches: choices.switches });
  }

  tell();
  offer();
  return {
    el,
    fit(aspect) {
      const see = zoom(el, aspect, 180, 22, 640, 466, 0.5);
      cover(backdrop, 420, aspect ? see : undefined);
      // On a small screen the count sits under the board, where nothing else is.
      set(count, aspect ? { x: see.left + 14, y: see.top < -20 ? see.top + 36 : 398 } : { x: 40, y: 48 });
    },
    get linger() { return over ? 1.8 : 1; },
    key(ch) {
      if (over || ch === ' ') return;
      idle = 0;
      const { done, missed, lost, hit } = choices.key(ch);
      if (missed || lost) { jolt(body, 'wobble'); if (lost && !shown) help(); return; }
      if (!hit) return;
      if (!done) {
        mark([hit]);
        walk();
        jolt(body, 'pulse-once');
        if (at + hit.word.pos >= END) arrive();
        return;
      }
      turns++;
      walk();
      at = landing(done);
      choices.items = [];
      if (at >= END) return arrive();
      wake(at);
      const to = JUMPS[at];
      if (to) {
        floatText(el, to > at ? t.boardUp : t.boardDown, ...spot(to));
        sound[to > at ? 'pop' : 'laugh']();
        at = to;
        wake(at);
      }
      jolt(body, 'leap');
      offer();
    },
    tick(dt) {
      if (over || shown || choices.items.some((x) => x.word.pos > 0)) return;
      if ((idle += dt) >= PATIENCE) help();
    },
  };
}
