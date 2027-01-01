import { ANIMALS } from '../content/animals';
import { COLORS } from '../content/character';
import { t } from '../content/nl';
import { sound } from '../core/audio';
import { chooseTarget, effort, suggested, TypedWord } from '../core/typing';
import { animalMarkup } from '../ui/animals';
import { behind } from '../ui/backdrops';
import { heroMarkup } from '../ui/character';
import { markup, s, set, wordLabel } from '../ui/dom';
import { cover, floatText, hearts, jolt, moveTo, pick, zoom } from './fx';
import { H, W, type Game, type GameApi } from './types';

const LANES = 6, LIVES = 5, POWER = 6, TOP = 96, GROUND = 430;
/** Without a clock: how many hang in the air, and how far they move per finished word and per mistake. */
const WAITING = 3, STEP = 1 / 8, SLIP = 1 / 16;
/** In the tower: how many of the animals have a name. */
const NAMES = 7;
/** Part of the way in which a bonbon flies from the crater to its lane. */
const SPREAD = 0.06;
const PALETTE = Object.values(COLORS);

interface Candy { word: TypedWord; lane: number; x: number; /** From 0 (just appeared) to 1 (gone). */ way: number; speed: number; el: SVGGElement; update(pos: number): void }

/** Falling sweets to eat, or (`rescue`) animals in rising bubbles to free. */
export function hap(api: GameApi, rescue = false): Game {
  const goal = rescue ? 14 : api.stage.target ?? 24;
  /** The bonbon rain: sweets shoot out of the crater and spread to their lanes. */
  const rain = !rescue && api.stage.scene === 'vulkaan';
  /** Candyfloss sticks: the hero grows a beard of it, and a sneeze blows it off. */
  const soft = !rescue && api.stage.scene === 'wolken';
  /** The Slurper sucks the bubbles up through a pipe, and some animals have a name. */
  const tower = rescue && !!api.stage.names;
  let made = 0, named = 0;
  /** First two small words, then one name at a time. */
  const text = (): string => {
    if (!tower || made++ < 2 || named >= NAMES || candies.some((c) => /^[A-Z]/.test(c.word.text))) return api.nextWord();
    named++;
    return api.nextName();
  };
  /** How much higher and narrower the field is on a small screen; there the lanes make three columns. */
  let extra = 0, narrow = false;
  const height = (way: number) => (rescue ? 350 - way * (270 + extra) : TOP - extra + way * (GROUND - TOP + extra));
  const column = (lane: number) => (narrow ? 312 + (lane % 3) * 188 : 100 + lane * 160);
  const HERO = { x: 500, y: rescue ? 442 : 405 };
  const hero = markup(heroMarkup(api.profile.character));
  const beard = s('g', { class: 'beard' });
  if (soft) hero.append(beard);
  const groom = () => beard.replaceChildren(...[[0, 30, 15], [-20, 24, 13], [20, 24, 13], [-10, 44, 14], [12, 46, 14], [0, 62, 12]].slice(0, power).map(([cx, cy, r]) => s('circle', { cx, cy, r, fill: '#ffc0d9', stroke: '#ff8fb3', 'stroke-width': 3 })));
  const heroBox = s('g', { transform: `translate(${HERO.x} ${HERO.y})${rescue ? ' scale(.75)' : ''}` }, hero);
  const layer = s('g');
  const life = hearts(LIVES, 40, 40);
  const count = s('text', { x: 960, y: 50, class: 'big right', 'font-size': 40 });
  const meter = s('rect', { x: 400, y: 24, width: 0, height: 22, rx: 11, fill: '#ffd23f' });
  const ready = s('text', { x: 500, y: 82, class: 'big ready', 'font-size': 32 }, t.power);
  const backdrop = tower ? behind('toren', 452) : rescue ? behind('moeras', 452) : rain ? behind('vulkaan', 452) : soft ? behind('wolken', 452) : undefined;
  const bar = s('g', {}, s('rect', { x: 400, y: 24, width: 200, height: 22, rx: 11, class: 'track' }), meter, ready);
  const pipe = markup('<path d="M-900-400H1900V6H-900Z" fill="#4b3f78"/><path d="M-900 6H1900" stroke="#8fa7ab" stroke-width="14"/>' + [345, 655].map((x) => `<path d="M${x - 62}-30H${x + 62}L${x + 46} 34H${x - 46}Z" fill="#8fa7ab" stroke="#2a1430" stroke-width="5"/><ellipse class="pulse-slow" cx="${x}" cy="34" rx="46" ry="9" fill="#2a1430"/>`).join(''));
  const el = s('svg', { viewBox: `0 0 ${W} ${H}`, class: `field${tower ? ' tower' : rescue ? ' swamp' : rain ? ' volcano' : soft ? ' clouds' : ''}` }, backdrop,
    s('path', { d: 'M-900 452H1900V500H-900Z', class: tower ? 'tower-floor' : rescue ? 'swamp-water' : soft ? 'cloud-floor' : 'ground' }), s('path', { d: 'M-900 452H1900', class: tower ? 'tower-line' : rescue ? 'bank-line' : soft ? 'cloud-line' : 'ground-line' }),
    tower && pipe, layer, heroBox, life.el, count, bar);

  let candies: Candy[] = [];
  let eaten = 0, lives = LIVES, power = 0, wait = 0, over = false;

  function spawn(): void {
    const lanes = Array.from({ length: LANES }, (_, i) => i).filter((l) => !candies.some((c) => c.lane === l));
    if (!lanes.length) return;
    // Two sweets in one column could cover each other.
    const open = narrow ? lanes.filter((l) => !candies.some((c) => c.lane % 3 === l % 3)) : lanes;
    const lane = pick(open.length ? open : lanes);
    const word = new TypedWord(text());
    const label = wordLabel(word.text, 0, 13, 40);
    const half = 26 + effort(word.text) * 13;
    const fill = PALETTE[Math.floor(Math.random() * PALETTE.length)];
    const g = rescue ? s('g', { class: 'candy' }, markup(animalMarkup(pick(ANIMALS)), { transform: 'translate(0 -36) scale(.72)' }), s('circle', { cy: -20, r: 66, class: 'bubble' }),
      s('rect', { x: -half + 4, y: -20, width: half * 2 - 8, height: 48, rx: 23, class: 'label' }), label.el) : soft ? s('g', { class: 'candy' }, ...Array.from({ length: Math.ceil(half / 17) + 1 }, (_, i) => s('circle', { cx: -half + (i * 2 * half) / Math.ceil(half / 17), cy: i % 2 ? -12 : 9, r: 30, fill: i % 2 ? '#ffd9e8' : '#ffb0d0' })),
      s('rect', { x: -half + 4, y: -22, width: half * 2 - 8, height: 44, rx: 21, class: 'label' }), label.el) : s('g', { class: 'candy' },
      s('path', { d: `M${-half + 6} 0L${-half - 26}-22V22ZM${half - 6} 0L${half + 26}-22V22Z`, fill }),
      s('rect', { x: -half, y: -30, width: half * 2, height: 60, rx: 28, fill }),
      s('rect', { x: -half + 9, y: -22, width: half * 2 - 18, height: 44, rx: 21, class: 'label' }), label.el);
    layer.append(g);
    candies.push({ word, lane, x: column(lane), way: rain && !api.timed ? SPREAD : 0, speed: api.tempo / (rescue ? 9 + 2 * effort(word.text) : 7 + 1.8 * word.text.length), el: g, update: label.update });
  }

  function eat(c: Candy): void {
    candies = candies.filter((o) => o !== c);
    if (rescue) {
      // The bubble bursts and the animal joins the others on the bank.
      c.el.classList.add('freed');
      const bank = 40 + (eaten % 14) * 71 + (eaten % 14 > 6 ? 30 : -10);
      moveTo(c.el, narrow ? 500 + (bank - 500) * 0.6 : bank, 436, narrow ? ' scale(.4)' : ' scale(.55)');
      eaten++;
      return;
    }
    c.el.classList.add('sucked');
    c.el.style.transform = `translate(${HERO.x}px,${HERO.y}px) scale(.1)`;
    setTimeout(() => c.el.remove(), 260);
    eaten++;
    hero.classList.remove('gulp');
    void hero.getBoundingClientRect();
    hero.classList.add('gulp');
  }

  function refresh(): void {
    candies.sort((a, b) => b.way - a.way);
    const now = suggested(candies);
    candies.forEach((c) => c.el.classList.toggle('now', c === now));
    api.expect(now?.word.next ?? '');
    count.textContent = `${Math.min(eaten, goal)}/${goal}`;
    set(meter, { width: (power / POWER) * 200 });
    ready.classList.toggle('show', power >= POWER);
    if (soft) groom();
    life.update(lives);
    if (!over && (eaten >= goal || lives <= 0)) { over = true; api.finish(lives > 0, [], { livesLeft: lives, eaten }); }
  }

  /** Draws everything in its place and takes away what got lost. */
  function drop(): void {
    for (const c of [...candies]) {
      const spread = rain ? Math.min(1, c.way / SPREAD) : 1;
      moveTo(c.el, 500 + (c.x - 500) * spread, height(c.way), spread < 1 ? ` scale(${0.4 + 0.6 * spread})` : '');
      if (c.way < 1) continue;
      candies = candies.filter((o) => o !== c);
      c.el.remove();
      lives--;
      sound.hurt();
      api.struggle();
      refresh();
    }
  }
  /** Without a clock nothing comes by itself, so this follows everything that can take words away. */
  function fill(): void {
    while (candies.length < WAITING && !over) spawn();
    drop();
    refresh();
  }

  if (api.timed) refresh(); else { layer.classList.add('calm'); fill(); }

  return {
    el,
    fit(aspect) {
      const see = zoom(el, aspect, 200, 0, 600, 490, 1);
      narrow = !!aspect;
      extra = narrow ? -see.top : 0;
      set(life.el, { transform: narrow ? `translate(${see.left - 6} ${see.top})` : '' });
      set(count, narrow ? { x: see.right - 14, y: see.top + 50 } : { x: 960, y: 50 });
      set(bar, { transform: narrow ? `translate(65 ${see.top})` : '' });
      set(pipe, { transform: narrow ? `translate(200 ${see.top}) scale(.6 1)` : '' });
      if (backdrop) cover(backdrop, 452, narrow ? see : undefined);
      candies.forEach((c) => { c.x = column(c.lane); });
      drop();
    },
    key(ch) {
      if (ch === ' ') {
        if (power < POWER) return;
        power = 0;
        sound.power();
        floatText(el, rescue ? t.freeAll : soft ? t.sneeze : 'HAAAP!', HERO.x, 300);
        [...candies].forEach(eat);
        refresh();
        if (!api.timed) fill();
        return;
      }
      if (!candies.length) return;
      const c = chooseTarget(candies, ch);
      if (!c) {
        const now = suggested(candies)!;
        api.miss(now.word.next, ch);
        if (!api.timed) { now.way += SLIP; drop(); fill(); }
        return;
      }
      if (!api.shift(c.word.next)) return jolt(c.el.querySelector('.label')!, 'pulse-once');
      c.word.type(ch);
      c.update(c.word.pos);
      api.hit(ch);
      if (c.word.done) { sound.pop(); power = Math.min(POWER, power + 1); eat(c); if (!api.timed) { candies.forEach((o) => { o.way += STEP; }); drop(); } }
      refresh();
      if (!api.timed) fill();
    },
    tick(dt) {
      if (over || !api.timed) return;
      wait -= dt;
      if (wait <= 0 || (candies.length < 2 && wait > 0.5)) {
        if (wait > 0) wait = 0.5;
        // One at a time out of the crater, so that every word can be read.
        else if (rain && candies.some((c) => c.way < SPREAD)) wait = 0.2;
        else {
          spawn();
          const size = effort(candies.at(-1)?.word.text ?? 'a');
          wait = (rescue ? 1.5 + 1.1 * size : Math.max(3, 0.8 + 1.1 * size)) / api.tempo;
        }
        refresh();
      }
      candies.forEach((c) => { c.way += c.speed * dt; });
      drop();
    },
  };
}
