import { inRound } from '../content/stage';
import { sound } from '../core/audio';
import { heroMarkup } from '../ui/character';
import { markup, s, set, wordLabel } from '../ui/dom';
import { Choices, differentWords, type Option } from './choices';
import { floatText, jolt, moveTo, pick, zoom } from './fx';
import { H, W, type Game, type GameApi } from './types';

const STEP = 250, LANES = [175, 285, 395], START = 170;
const PAD = 'M-84 0Q-84-24 0-26Q84-24 84 0Q84 25 0 27Q-84 25-84 0Z';

interface Pad extends Option { x: number; lane: number; fly?: SVGElement }

/** Hop across the swamp. Every hop is a choice between two words; no clock, no losing. */
export function sprong(api: GameApi): Game {
  const HOPS = inRound(api.stage) ? 18 : 14;
  const world = s('g', { class: 'camera' });
  const pads = s('g'), front = s('g');
  const hero = markup(heroMarkup(api.profile.character), { transform: 'translate(0 -52) scale(.95)' });
  const body = s('g', {}, hero);
  const heroBox = s('g', { class: 'hopper' }, body);
  const ripples = Array.from({ length: 60 }, (_, i) => `<path d="M${i * 71 - 300} ${100 + (i * 97) % 380}q18-9 36 0t36 0" stroke="#fff" stroke-opacity=".13" stroke-width="6" fill="none" stroke-linecap="round"/>`).join('');
  const reeds = Array.from({ length: 34 }, (_, i) => `<path d="M${i * 125 - 200} ${i % 2 ? 505 : 110}q${i % 3 * 6 - 6}-46 ${i % 3 * 10 - 10}-84" stroke="#2f7a4d" stroke-width="7" fill="none" stroke-linecap="round"/><ellipse cx="${i * 125 - 200 + i % 3 * 10 - 10}" cy="${i % 2 ? 415 : 20}" rx="8" ry="20" fill="#8a5230"/>`).join('');
  const end = START + (HOPS + 1) * STEP;
  world.append(markup(ripples + reeds + `<path d="M-700 60H70Q110 285 70 520H-700Z" fill="#3f8a4f"/><path d="M${end - 90} 60H${end + 900}V520H${end - 90}Q${end - 140} 285 ${end - 90} 60Z" fill="#3f8a4f"/><text x="${end + 60}" y="180" font-size="90">🏁</text>`), pads, heroBox, front);
  const count = s('text', { x: 40, y: 48, class: 'big left', 'font-size': 36 }, '✨ 0');
  const progress = s('rect', { x: 300, y: 24, width: 0, height: 14, rx: 7, fill: '#ffd23f' });
  const bar = s('g', {}, s('rect', { x: 300, y: 24, width: 600, height: 14, rx: 7, class: 'track' }), progress);
  const el = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'field swamp' }, world, count, bar);

  const choices = new Choices<Pad>(api);
  let hops = 0, lane = 1, flies = 0, slips = 0, over = false;
  /** Where the hero is, and whether the camera follows from the first step. */
  let x = 60, y = LANES[1]!, close = false;

  function place(toX: number, toY: number): void {
    [x, y] = [toX, toY];
    moveTo(heroBox, x, y);
    moveTo(world, close ? 260 - x : Math.min(0, 260 - x), 0);
  }

  function offer(): void {
    const x = START + (hops + 1) * STEP - 40;
    // Neighbouring lanes only, so every jump looks possible.
    const lanes = lane === 1 ? pick([[0, 1], [1, 2], [0, 2]]) : lane === 0 ? [0, 1] : [1, 2];
    const words = differentWords(api, 2);
    const longest = words[0]!.text.length > words[1]!.text.length ? 0 : words[1]!.text.length > words[0]!.text.length ? 1 : -1;
    const next = words.map((word, i): Pad => {
      const y = LANES[lanes[i]!]!;
      const label = wordLabel(word.text, 0, 12, word.text.length > 7 ? 27 : 34);
      const fly = i === longest ? s('text', { y: -34, 'font-size': 36, 'text-anchor': 'middle', class: 'firefly' }, '✨') : undefined;
      const el = s('g', { class: 'pad' }, s('path', { d: PAD, class: 'leaf' }), label.el);
      if (fly) el.append(fly);
      pads.append(s('g', { transform: `translate(${x} ${y})` }, el));
      return { word, el, update: label.update, x, lane: lanes[i]!, fly };
    });
    choices.set(next);
  }

  place(x, y);
  offer();

  return {
    el,
    fit(aspect) {
      const see = zoom(el, aspect, 165, 28, 455, 415);
      close = !!aspect;
      set(count, close ? { x: see.left + 14, y: see.top + 40 } : { x: 40, y: 48 });
      const scale = (see.right - see.left - 130) / 600;
      set(bar, { transform: close ? `translate(${see.left + 115 - 300 * scale} ${see.top - 3}) scale(${scale} 1)` : '' });
      place(x, y);
    },
    key(ch) {
      if (over || ch === ' ') return;
      const { done, missed } = choices.key(ch);
      if (missed) {
        jolt(body, 'wobble');
        if (++slips % 3 === 0) { jolt(body, 'dip'); sound.splash(); }
      }
      if (!done) return;
      slips = 0;
      hops++;
      choices.items.forEach((p) => p !== done && p.el.classList.add('sink'));
      done.el.classList.remove('now');
      done.el.classList.add('landed');
      jolt(body, 'leap');
      sound.pop();
      lane = done.lane;
      place(done.x, LANES[lane]!);
      if (done.fly) { flies++; done.fly.remove(); count.textContent = `✨ ${flies}`; }
      progress.setAttribute('width', String((hops / HOPS) * 600));
      if (hops >= HOPS) {
        over = true;
        setTimeout(() => { jolt(body, 'leap'); place(end + 20, 300); floatText(el, '🎉', 500, 200); }, 450);
        return api.finish(true, [], { flies });
      }
      offer();
    },
    tick() {},
  };
}
