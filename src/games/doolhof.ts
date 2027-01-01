import { MAZE, STEPS, SWEET, type Crossing } from '../content/labyrinth';
import { t } from '../content/nl';
import { freePlay } from '../content/stage';
import { sound } from '../core/audio';
import { TypedWord } from '../core/typing';
import { heroMarkup } from '../ui/character';
import { markup, s, set, wordLabel } from '../ui/dom';
import { Choices, clash, near, type Option } from './choices';
import { jolt, moveTo, zoom } from './fx';
import { H, W, type Game, type GameApi } from './types';

/** Distance between two crossings, and how far a side corridor goes. */
const CELL = [430, 310] as const, DEAD = 0.56;
/** Where the words are, seen from the crossing. */
const PLATE = [186, 140] as const;
/** Seconds to look at what was found; the hands rest. */
const LOOK = 1.3;
const SWEETS = MAZE.flatMap((c) => c.sides).filter((x) => x.find === SWEET).length;

type Way = Crossing['way'];
interface Corridor extends Option { way: Way; /** Undefined for the way out. */ find?: string; box: SVGGElement }

/** Find the way through a licorice maze: every letter is a step into a corridor. No clock, no losing. */
export function doolhof(api: GameApi): Game {
  const world = s('g', { class: 'camera' });
  const halls = s('g'), finds = s('g'), plates = s('g');
  const body = s('g', {}, markup(heroMarkup(api.profile.character), { transform: 'translate(0 -10) scale(.66)' }));
  const hero = s('g', { class: 'hopper' }, body);
  const coils = Array.from({ length: 70 }, (_, i) => {
    const x = -700 + (i % 14) * 210 + (Math.floor(i / 14) % 2) * 100, y = -820 + Math.floor(i / 14) * 330;
    return `<path transform="translate(${x} ${y}) rotate(${i * 47})" d="M0 0a10 10 0 1 1 14 10a26 26 0 1 1 14-34a42 42 0 0 1 8 36" fill="none" stroke="#3d2c58" stroke-width="13" stroke-linecap="round"/>`;
  }).join('');
  world.append(markup(coils), halls, finds, hero, plates);
  const count = s('text', { x: 40, y: 50, class: 'big left', 'font-size': 32 });
  const title = s('text', { x: 500, y: 50, class: 'big', 'font-size': 28 }, t.mazeStart);
  const el = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'field maze' }, world, count, title);

  const choices = new Choices<Corridor>(api);
  const used = new Set<string>();
  /** The way out gives X and Y a turn each; without those letters any word will do. */
  const story = !freePlay(api.stage);
  let step = 0, sweets = 0, rest = 0, over = false;
  /** Side corridors of this crossing that were not visited yet. */
  let sides: Crossing['sides'] = [];

  const place = ([c, r]: readonly [number, number]): [number, number] => [c * CELL[0], r * CELL[1]];
  const along = (way: Way, part: number): [number, number] => {
    const [x, y] = place(MAZE[step]!.at), [dx, dy] = STEPS[way];
    return [x + dx * CELL[0] * part, y + dy * CELL[1] * part];
  };
  const stand = (x: number, y: number): void => {
    moveTo(hero, x, y);
    // The view goes along halfway, so that the word that is being typed never leaves it.
    const [cx, cy] = place(MAZE[step]!.at);
    moveTo(world, 500 - cx - (x - cx) * 0.4, 262 - cy - (y - cy) * 0.4);
  };
  const tell = () => { count.textContent = `${SWEET} ${sweets}/${SWEETS}`; };

  /** A piece of corridor appears as soon as somebody can look into it. */
  function dig(way: Way, part: number): void {
    const [x, y] = along(way, 0), [x2, y2] = along(way, part);
    halls.prepend(s('path', { d: `M${x} ${y}L${x2} ${y2}`, class: 'hall-edge' }));
    halls.append(s('path', { d: `M${x} ${y}L${x2} ${y2}`, class: 'hall' }));
  }

  function word(taken: string[], letter = ''): string {
    const wanted = letter ? api.stage.words.filter((w) => w.includes(letter) && !used.has(w)) : [];
    for (let tries = 0; ; tries++) {
      const w = wanted.length ? wanted[Math.floor(Math.random() * wanted.length)]! : api.nextWord();
      if (w.length > 8 && tries < 200) continue;
      if (used.has(w) && tries < 60) continue;
      if (taken.some((o) => near(o[0]!, w[0]!) || clash(o, w)) && tries < 120) continue;
      if (taken.some((o) => o[0] === w[0]) && tries < 200) continue;
      return w;
    }
  }

  function offer(): void {
    const { way } = MAZE[step]!;
    const words: string[] = [];
    plates.replaceChildren();
    choices.set([{ way, find: undefined as string | undefined }, ...sides].map((x): Corridor => {
      const text = word(words, story && !x.find ? 'xy'[step % 2] : '');
      words.push(text);
      const size = text.length > 6 ? 29 : 34, half = Math.max(48, text.length * size * 0.31 + 18);
      const label = wordLabel(text, 0, size * 0.34, size);
      const el = s('g', { class: 'jar' }, s('rect', { x: -half, y: -28, width: half * 2, height: 56, rx: 24, class: 'plate' }), label.el);
      const [x0, y0] = along(x.way, 0), [dx, dy] = STEPS[x.way];
      const box = s('g', { transform: `translate(${x0 + dx * PLATE[0]} ${y0 + dy * PLATE[1]})` }, el);
      plates.append(box);
      return { word: new TypedWord(text), el, update: label.update, way: x.way, find: x.find, box };
    }));
    words.forEach((w) => used.add(w));
  }

  /** Arrives at a crossing: the corridors open, and drops show the way. */
  function arrive(): void {
    const { way, sides: others } = MAZE[step]!;
    sides = [...others];
    others.forEach((x) => dig(x.way, DEAD));
    dig(way, 1);
    [0.15, 0.21, 0.27].forEach((part, i) => {
      const [x, y] = along(way, part);
      halls.append(s('circle', { cx: x + (i % 2 ? 9 : -5), cy: y + (i % 2 ? 24 : 34), r: 8 - i, class: 'drip-drop' }));
    });
    // A little sparkle for who looks well: there is something sweet in there.
    others.filter((x) => x.find === SWEET).forEach((x) => { const [px, py] = along(x.way, 0.15); halls.append(s('text', { x: px + (STEPS[x.way][0] ? 0 : 36), y: py - (STEPS[x.way][0] ? 34 : 10), 'font-size': 24, class: 'sparkle' }, '✨')); });
    stand(...place(MAZE[step]!.at));
    offer();
  }

  function finish(): void {
    over = true;
    plates.replaceChildren();
    choices.set([]);
    jolt(body, 'leap');
    title.textContent = t.mazeDone;
    sound.power();
    api.finish(true, sweets === SWEETS ? ['explorer'] : [], { sweets, switches: choices.switches });
  }

  tell();
  arrive();
  return {
    el,
    fit(aspect) {
      const see = zoom(el, aspect, 210, 62, 580, 400, 0.5);
      set(count, { x: aspect ? see.left + 14 : 40, y: aspect ? see.top + 40 : 50 });
      title.classList.toggle('off', !!aspect);
    },
    get linger() { return over ? 1.8 : 1; },
    key(ch) {
      if (over || rest > 0 || ch === ' ') return;
      const { done, missed, hit } = choices.key(ch);
      if (missed) return jolt(body, 'wobble');
      if (!hit) return;
      title.textContent = '';
      stand(...along(hit.way, (hit.word.pos / hit.word.text.length) * (hit.find ? DEAD - 0.08 : 1)));
      if (!done) return;
      if (!done.find) {
        sound.pop();
        if (++step < MAZE.length) return arrive();
        step--;
        return finish();
      }
      // A side corridor is never for nothing.
      const [x, y] = along(done.way, DEAD - 0.08), sweet = done.find === SWEET;
      const thing = s('text', { x: 0, y: 20, 'font-size': 58, 'text-anchor': 'middle', class: 'pop-in' }, done.find);
      finds.append(s('g', { transform: `translate(${x} ${y})` }, thing));
      if (sweet) { sweets++; tell(); sound.power(); jolt(body, 'gulp'); } else { sound.laugh(); jolt(body, 'burp'); }
      title.textContent = sweet ? t.mazeSweet : t.mazeFunny;
      sides = sides.filter((o) => o.way !== done.way);
      plates.replaceChildren();
      choices.set([]);
      rest = LOOK;
    },
    tick(dt) {
      if (rest <= 0 || (rest -= dt) > 0) return;
      title.textContent = '';
      stand(...place(MAZE[step]!.at));
      offer();
    },
  };
}
