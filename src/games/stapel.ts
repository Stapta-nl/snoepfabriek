import { COLORS } from '../content/character';
import { STACK } from '../content/clouds';
import { t } from '../content/nl';
import { sound } from '../core/audio';
import { TypedWord } from '../core/typing';
import { behind } from '../ui/backdrops';
import { heroMarkup } from '../ui/character';
import { markup, s, set, wordLabel } from '../ui/dom';
import { Choices, clash, near, type Option } from './choices';
import { cover, floatText, jolt, moveTo, pick, say, shuffled, zoom } from './fx';
import { H, W, type Game, type GameApi } from './types';

const LAYERS = 10, LAYER = 88, GROUND = 446;
/** The top of the tower stays at this height; everything below sinks out of sight. */
const SIGHT = 312;
/** Every fourth turn the suggestion does not practise the newest letter. */
const OTHER = 4;
/** Halfway up everybody looks at the view for a moment, so that hands can rest: after this layer, for so many seconds. */
const HALFWAY = 5, VIEW = 2.2;
const SIDES = [300, 700] as const, HIGH = 112;
const TRAYS = Object.values(COLORS);

interface Thing extends Option { text: string; x: number; carrier: SVGGElement }

/** Stack the silliest things up to the castle. A mistake only makes it wobble; no clock, no losing. */
export function stapel(api: GameApi): Game {
  const things = Object.keys(STACK).filter((w) => [...w].every((c) => api.letters.includes(c)));
  const left = new Set(shuffled(things));
  const newest = api.stage.newKeys || (api.letters.includes('z') ? 'z' : '');

  const tower = s('g', { class: 'hopper slow' }, markup(`<path d="M-420 ${GROUND + 260}V${GROUND + 24}Q-380 ${GROUND - 14} -300 ${GROUND + 8}Q-250 ${GROUND - 34} -160 ${GROUND - 2}Q-90 ${GROUND - 30} 0 ${GROUND - 2}Q90 ${GROUND - 32} 170 ${GROUND}Q260 ${GROUND - 30} 310 ${GROUND + 10}Q390 ${GROUND - 10} 420 ${GROUND + 26}V${GROUND + 260}Z" fill="#ffe3ef"/>`, { transform: 'translate(500 0) scale(2.6 1)' }));
  const sway = s('g');
  tower.append(sway);
  const body = s('g', {}, markup(heroMarkup(api.profile.character), { transform: 'translate(0 -40) scale(.66)' }));
  const hero = s('g', { class: 'hopper' }, markup('<path d="M-46 10Q-50-12-26-12Q-14-26 6-18Q36-24 40-4Q54 12 32 18H-30Q-44 18-46 10Z" fill="#fff"/>'), body);
  const air = s('g');
  const status = s('text', { x: 960, y: 44, class: 'big right', 'font-size': 32 });
  const title = s('text', { x: 500, y: 210, class: 'big', 'font-size': 32 });
  const backdrop = behind('wolken', 470);
  const el = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'field clouds' }, backdrop, tower, hero, air, status, title);

  const choices = new Choices<Thing>(api);
  let built = 0, straight = 0, rest = 0, crooked = false, over = false, room = Infinity;
  /** Crooked layers that are still waiting for a good one on top. */
  const slanted: SVGGElement[] = [];
  const top = () => Math.max(GROUND - built * LAYER, SIGHT);

  /** One thing on its tray; words without a picture become a cushion. */
  function draw(text: string): SVGGElement {
    const tray = TRAYS[(built * 3 + text.length) % TRAYS.length];
    const what = STACK[text] ? s('text', { y: -22, 'font-size': 64 }, STACK[text])
      : markup(`<path d="M-58-62Q0-76 58-62Q72-44 58-24Q0-12-58-24Q-72-44-58-62Z" fill="${pick(TRAYS)}" stroke="#2a1430" stroke-width="4"/><path d="M-34-52Q0-60 30-54" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="6" stroke-linecap="round"/>`);
    return s('g', {}, what, s('rect', { x: -76, y: -20, width: 152, height: 20, rx: 9, fill: tray, stroke: '#2a1430', 'stroke-width': 4 }));
  }

  /** A word for the next turn that cannot be mixed up with `other`. */
  function word(other?: string): string {
    const fits = (w: string) => !other || !(near(w[0]!, other[0]!) || clash(w, other));
    const list = [...left].filter(fits);
    const wanted = newest && !other && (built + 1) % OTHER ? list.filter((w) => [...newest].some((c) => w.includes(c))) : [];
    const found = pick(wanted.length ? wanted : list.length > 4 ? list : [...list, '', '', '', '']);
    if (found) return found;
    for (let tries = 0; ; tries++) {
      const w = api.nextWord();
      if (w !== other && (fits(w) || (tries > 60 && w[0] !== other![0]) || tries > 120) && !(tries < 120 && other && (w.startsWith(other) || other.startsWith(w)))) return w;
    }
  }

  function offer(): void {
    const first = word(), second = word(first);
    const places = shuffled([0, 1]);
    air.replaceChildren();
    crooked = false;
    choices.set([first, second].map((text, i): Thing => {
      const label = wordLabel(text, 0, 13, text.length > 7 ? 30 : 38);
      const half = Math.max(66, text.length * 12 + 20);
      const plate = s('g', { transform: 'translate(0 64)' }, s('rect', { x: -half, y: -30, width: half * 2, height: 62, rx: 24, class: 'plate' }), label.el);
      const load = s('g', { transform: 'translate(0 12)' }, draw(text));
      const el = s('g', { class: 'jar' }, s('path', { d: 'M0-52L-46-96M0-52L46-96', stroke: '#fff6dc', 'stroke-width': 3 }), s('text', { x: -46, y: -88, 'font-size': 36 }, '🎈'), s('text', { x: 46, y: -88, 'font-size': 36 }, '🎈'), load, plate);
      const carrier = s('g', { class: 'hopper' }, el);
      const x = SIDES[places[i]!]!;
      moveTo(carrier, x, HIGH);
      air.append(carrier);
      return { word: new TypedWord(text), el, text, x, carrier, update: label.update };
    }));
    say(title, '');
    status.textContent = `${built}/${LAYERS}`;
    moveTo(hero, 372, top() - 6);
  }

  /** The thing that was chosen sinks towards the tower, a bit for every letter. */
  function lower(thing: Thing): void {
    const part = thing.word.pos / thing.word.text.length;
    for (const x of choices.items) {
      const mine = x === thing;
      x.carrier.style.opacity = mine ? '' : '.45';
      moveTo(x.carrier, mine ? x.x + (500 - x.x) * 0.25 * part : x.x, HIGH + (mine ? part * 34 : 0));
    }
  }

  function land(thing: Thing): void {
    const box = s('g', { class: 'layer' }, s('g', { class: 'pop-in' }, draw(thing.text)));
    const side = pick([-1, 1]);
    box.style.transform = crooked ? `translate(${side * 15}px) rotate(${side * 7}deg)` : 'none';
    sway.append(s('g', { transform: `translate(500 ${GROUND - built * LAYER})` }, box));
    if (crooked) slanted.push(box);
    else { const old = slanted.pop(); if (old) old.style.transform = 'none'; }
    left.delete(thing.text);
    built++;
    if (!crooked) straight++;
    moveTo(tower, 0, top() - (GROUND - built * LAYER));
    sway.classList.toggle('swaying', slanted.length > 0);
    jolt(body, 'pulse-once');
    sound[crooked ? 'laugh' : 'pop']();
    if (crooked && built < LAYERS) floatText(el, t.stackOops, 500, 230);
  }

  offer();
  return {
    el,
    fit(aspect) {
      const see = zoom(el, aspect, 190, 0, 620, 490, 0.5);
      cover(backdrop, 470, aspect ? see : undefined);
      room = aspect ? see.right - see.left - 30 : Infinity;
      // Between the two things in the air, because those need the corners.
      set(status, aspect ? { x: 540, y: see.top + 40 } : { x: 960, y: 44 });
    },
    get linger() { return over ? 2.4 : 1; },
    key(ch) {
      if (over || rest > 0 || ch === ' ') return;
      const { done, missed, hit } = choices.key(ch);
      if (missed) { crooked = true; jolt(sway, 'wobble'); return; }
      if (hit) lower(hit);
      if (!done) return;
      land(done);
      if (built === HALFWAY) {
        rest = VIEW;
        air.replaceChildren();
        choices.set([]);
        status.textContent = `${built}/${LAYERS}`;
        say(title, t.stackView, room);
        return;
      }
      if (built < LAYERS) return offer();
      over = true;
      air.replaceChildren();
      choices.set([]);
      status.textContent = `${built}/${LAYERS}`;
      el.append(s('text', { x: 690, y: 330, 'font-size': 150, class: 'pop-in' }, '🏰'));
      moveTo(hero, 500, top() - 2);
      jolt(body, 'leap');
      floatText(el, t.stackDone, 500, 170);
      sound.power();
      api.finish(true, [], { straight, switches: choices.switches });
    },
    tick(dt) { if (rest > 0 && (rest -= dt) <= 0) offer(); },
  };
}
