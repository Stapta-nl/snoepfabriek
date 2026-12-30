import { COLORS } from '../content/character';
import { t } from '../content/nl';
import { sound } from '../core/audio';
import { chooseTarget, suggested, TypedWord } from '../core/typing';
import { heroMarkup } from '../ui/character';
import { markup, s, set, wordLabel } from '../ui/dom';
import { floatText, hearts } from './fx';
import { H, W, type Game, type GameApi } from './types';

const LANES = 6, GOAL = 24, LIVES = 5, POWER = 6, GROUND = 430;
const PALETTE = Object.values(COLORS);

interface Candy { word: TypedWord; lane: number; x: number; y: number; speed: number; el: SVGGElement; update(pos: number): void }

/** Falling sweets: type one to inhale it before it hits the floor. */
export function hap(api: GameApi): Game {
  const HERO = { x: 500, y: 405 };
  const hero = markup(heroMarkup(api.profile.character));
  const heroBox = s('g', { transform: `translate(${HERO.x} ${HERO.y})` }, hero);
  const layer = s('g');
  const life = hearts(LIVES, 40, 40);
  const count = s('text', { x: 960, y: 50, class: 'big right', 'font-size': 40 });
  const meter = s('rect', { x: 400, y: 24, width: 0, height: 22, rx: 11, fill: '#ffd23f' });
  const ready = s('text', { x: 500, y: 82, class: 'big ready', 'font-size': 32 }, t.power);
  const el = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'field' },
    s('path', { d: 'M-900 452H1900V500H-900Z', class: 'ground' }), s('path', { d: 'M-900 452H1900', class: 'ground-line' }),
    layer, heroBox, life.el, count, s('rect', { x: 400, y: 24, width: 200, height: 22, rx: 11, class: 'track' }), meter, ready);

  let candies: Candy[] = [];
  let eaten = 0, lives = LIVES, power = 0, wait = 0, over = false;

  function spawn(): void {
    const lanes = Array.from({ length: LANES }, (_, i) => i).filter((l) => !candies.some((c) => c.lane === l));
    if (!lanes.length) return;
    const lane = lanes[Math.floor(Math.random() * lanes.length)]!;
    const word = new TypedWord(api.nextWord());
    const label = wordLabel(word.text, 0, 13, 40);
    const half = 26 + word.text.length * 13;
    const fill = PALETTE[Math.floor(Math.random() * PALETTE.length)];
    const g = s('g', { class: 'candy' },
      s('path', { d: `M${-half + 6} 0L${-half - 26}-22V22ZM${half - 6} 0L${half + 26}-22V22Z`, fill }),
      s('rect', { x: -half, y: -30, width: half * 2, height: 60, rx: 28, fill }),
      s('rect', { x: -half + 9, y: -22, width: half * 2 - 18, height: 44, rx: 21, class: 'label' }), label.el);
    layer.append(g);
    candies.push({ word, lane, x: 100 + lane * 160, y: 96, speed: 334 / ((7 + 1.8 * word.text.length) / api.tempo), el: g, update: label.update });
  }

  function eat(c: Candy): void {
    candies = candies.filter((o) => o !== c);
    c.el.classList.add('sucked');
    c.el.style.transform = `translate(${HERO.x}px,${HERO.y}px) scale(.1)`;
    setTimeout(() => c.el.remove(), 260);
    eaten++;
    hero.classList.remove('gulp');
    void hero.getBoundingClientRect();
    hero.classList.add('gulp');
  }

  function refresh(): void {
    candies.sort((a, b) => b.y - a.y);
    const now = suggested(candies);
    candies.forEach((c) => c.el.classList.toggle('now', c === now));
    api.expect(now?.word.next ?? '');
    count.textContent = `${Math.min(eaten, GOAL)}/${GOAL}`;
    set(meter, { width: (power / POWER) * 200 });
    ready.classList.toggle('show', power >= POWER);
    life.update(lives);
    if (!over && (eaten >= GOAL || lives <= 0)) { over = true; api.finish(lives > 0, [], { livesLeft: lives, eaten }); }
  }
  refresh();

  return {
    el,
    key(ch) {
      if (ch === ' ') {
        if (power < POWER) return;
        power = 0;
        sound.power();
        floatText(el, 'HAAAP!', HERO.x, 300);
        [...candies].forEach(eat);
        return refresh();
      }
      if (!candies.length) return;
      const c = chooseTarget(candies, ch);
      if (!c) return api.miss(suggested(candies)!.word.next, ch);
      c.word.type(ch);
      c.update(c.word.pos);
      api.hit(ch);
      if (c.word.done) { sound.pop(); power = Math.min(POWER, power + 1); eat(c); }
      refresh();
    },
    tick(dt) {
      if (over) return;
      wait -= dt;
      if (wait <= 0 || (candies.length < 2 && wait > 0.5)) {
        if (wait > 0) wait = 0.5;
        else { spawn(); wait = 3 / api.tempo; }
        refresh();
      }
      for (const c of [...candies]) {
        c.y += c.speed * dt;
        c.el.style.transform = `translate(${c.x}px,${c.y}px)`;
        if (c.y > GROUND) {
          candies = candies.filter((o) => o !== c);
          c.el.remove();
          lives--;
          sound.hurt();
          api.struggle();
          refresh();
        }
      }
    },
  };
}
