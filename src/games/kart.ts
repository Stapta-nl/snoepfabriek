import { DEFAULT_CHARACTER, type Character } from '../content/character';
import { t } from '../content/nl';
import { sound } from '../core/audio';
import { TypedWord } from '../core/typing';
import { GREY_BLOB, heroMarkup } from '../ui/character';
import { markup, s, set, wordLabel } from '../ui/dom';
import { floatText, zoom } from './fx';
import { H, W, type Game, type GameApi } from './types';

/** Race length in letters, when the room does not say. */
const NORMAL = 100;
const LANE_Y = [112, 182, 252, 322];
const kart = (fill: string) => `<path d="M-46 6H34L52 22V34H-50Z" fill="${fill}" stroke="#2a1430" stroke-width="4" stroke-linejoin="round"/><circle class="wheel" cx="-28" cy="36" r="12"/><circle class="wheel" cx="32" cy="36" r="12"/>`;

/** Without a clock, rivals move this much per good letter; the first also gains on mistakes. */
const PER_LETTER = [0.92, 0.8, 0.7], PER_MISS = 0.9;

interface Racer { at: number; /** Still to drive, without a clock. */ due: number; speed: number; slowed: number; el: SVGGElement; place: number }

/** Every good letter drives you forward. Golden words, typed without a mistake, give an item. */
export function kartRace(api: GameApi): Game {
  const LENGTH = api.stage.target ?? NORMAL;
  /** In the maze the Grey Blob is ahead of everybody, and the road is licorice. */
  const maze = api.stage.scene === 'labyrint';
  const rivals: Character[] = [
    { ...DEFAULT_CHARACTER, shape: 'ster', color: 'citroen', eyes: 'stoer', mouth: 'grijns' },
    { ...DEFAULT_CHARACTER, shape: 'lolly', color: 'appel', eyes: 'blij', mouth: 'tand' },
    { ...DEFAULT_CHARACTER, shape: 'boon', color: 'druif', eyes: 'slaperig', mouth: 'oeps' },
  ];
  const racer = (c: Character, lane: number, fill: string, speed: number, look = heroMarkup(c)): Racer => {
    const el = s('g', {}, markup(`<g transform="translate(-4 -22) scale(.62)">${look}</g>${kart(fill)}`));
    set(el, { transform: `translate(200 ${LANE_Y[lane]})` });
    return { at: 0, due: 0, speed, slowed: 0, el, place: 0 };
  };
  // Letters per second at normal tempo.
  const others = [racer(rivals[0]!, 0, '#ff8a3d', 1.3, maze ? GREY_BLOB : undefined), racer(rivals[1]!, 1, '#4aa8ff', 1.1), racer(rivals[2]!, 3, '#35d6b5', 0.85)];
  const me = racer(api.profile.character, 2, '#ff4f79', 0);
  const racers = [...others, me];

  const belt = s('path', { d: Array.from({ length: 36 }, (_, i) => `M${i * 80 - 900} 60V356`).join(''), class: 'belt' });
  const finish = s('g', {}, ...Array.from({ length: 24 }, (_, i) =>
    s('rect', { x: (i % 2) * 16, y: 60 + Math.floor(i / 2) * 24.7, width: 16, height: 24.7, fill: (i + Math.floor(i / 2)) % 2 ? '#fff' : '#2a1430' })));
  const place = s('text', { x: 40, y: 46, class: 'big left', 'font-size': 44 });
  const map = s('g', {}, s('rect', { x: 300, y: 24, width: 640, height: 10, rx: 5, class: 'track' }));
  const dots = racers.map((r) => s('circle', { cy: 29, r: r === me ? 12 : 8, fill: r === me ? '#ff4f79' : '#cfc3d8', stroke: '#fff', 'stroke-width': 2 }));
  map.append(...dots);
  const wordBox = s('g');
  const el = s('svg', { viewBox: `0 0 ${W} ${H}`, class: maze ? 'field maze' : 'field' },
    s('rect', { x: -900, y: 60, width: 2800, height: 296, class: maze ? 'road licorice' : 'road' }), belt, finish, ...others.slice(0, 2).map((r) => r.el), me.el, others[2]!.el, place, map, wordBox);

  const queue: { word: TypedWord; gold: boolean }[] = [];
  let made = 0, clean = true, over = false, shown = 0, finished = 0;
  let label: ReturnType<typeof wordLabel>;
  /** Middle of the word, and whether the next words are below it instead of next to it. */
  let middle = 500, small = false;

  function nextUp(): void {
    while (queue.length < 3) queue.push({ word: new TypedWord(api.nextWord()), gold: ++made % 4 === 0 });
    clean = true;
    draw();
  }

  function draw(): void {
    const [now, ...later] = queue;
    label = wordLabel(now!.word.text, middle, 448, 66);
    label.update(now!.word.pos);
    wordBox.replaceChildren(
      s('rect', { x: middle - 170, y: 384, width: 340, height: 92, rx: 30, class: now!.gold ? 'plate gold' : 'plate' }),
      label.el,
      ...later.map((q, i) => s('text', { x: small ? middle - 90 + i * 180 : 770 + i * 140, y: small ? 526 : 442, class: q.gold ? 'later gold' : 'later', 'font-size': small ? 40 : 32 }, q.word.text)));
    api.expect(now!.word.next);
  }

  function item(): void {
    sound.power();
    const leader = others.filter((r) => !r.place).sort((a, b) => b.at - a.at)[0];
    if (leader && leader.at > me.at && Math.random() < 0.5) {
      leader.slowed = 5; // seconds, or letters without a clock
      floatText(el, t.gum, 640, 130);
    } else {
      me.at += 5;
      floatText(el, t.boost, 420, 230);
    }
  }
  nextUp();

  return {
    el,
    fit(aspect) {
      // Your own kart is always at 340.
      const see = zoom(el, aspect, 235, 0, 420, 545), wide = see.right - see.left;
      const shift = aspect ? Math.max(0, wide - 420) * 0.25 : 0;
      if (shift) set(el, { viewBox: [see.left + shift, see.top, wide, see.bottom - see.top].join(' ') });
      small = !!aspect;
      middle = see.middle + shift;
      set(place, { x: see.left + shift + (small ? 14 : 40) });
      const scale = (wide - 130) / 660;
      set(map, { transform: small ? `translate(${see.left + shift + 110 - 300 * scale} ${29 * (1 - scale)}) scale(${scale})` : '' });
      draw();
    },
    key(ch) {
      if (over || ch === ' ') return;
      const { word, gold } = queue[0]!;
      if (!word.type(ch)) { clean = false; if (!api.timed) others[0]!.due += PER_MISS; return api.miss(word.next, ch); }
      api.hit(ch);
      me.at++;
      if (!api.timed) others.forEach((r, i) => { r.due += PER_LETTER[i]! * (r.slowed ? 0.3 : 1); r.slowed = Math.max(0, r.slowed - 1); });
      label.update(word.pos);
      api.expect(word.next);
      if (word.done) {
        if (gold && clean) item();
        queue.shift();
        nextUp();
      }
    },
    tick(dt) {
      if (over) return;
      for (const r of others) {
        if (!api.timed) {
          const step = r.due * Math.min(1, dt * 6);
          r.at += step;
          r.due -= step;
          continue;
        }
        r.slowed = Math.max(0, r.slowed - dt);
        // Rivals wait a little when far ahead, so the race stays exciting.
        const pace = r.at - me.at > 18 ? 0.55 : 1;
        r.at += r.speed * api.tempo * dt * pace * (r.slowed ? 0.3 : 1);
      }
      shown += (me.at - shown) * Math.min(1, dt * 6);
      racers.forEach((r, i) => {
        if (!r.place && r.at >= LENGTH) r.place = ++finished;
        const x = r === me ? 340 : 340 + (r.at - shown) * 22;
        const lane = LANE_Y[r === others[2] ? 3 : r === me ? 2 : i]!;
        set(r.el, { transform: `translate(${x} ${lane}) scale(.8)` });
        set(dots[i]!, { cx: 300 + Math.min(1, (r === me ? shown : r.at) / LENGTH) * 640 });
      });
      set(belt, { transform: `translate(${-((shown * 22) % 80)} 0)` });
      set(finish, { transform: `translate(${340 + (LENGTH - shown) * 22} 0)` });
      place.textContent = `${me.place || others.filter((r) => r.at > me.at).length + 1}e`;
      if (me.place || finished === 3) {
        over = true;
        api.finish(me.place > 0, me.place === 1 ? ['kart-first'] : [], { place: me.place || 4 });
      }
    },
  };
}
