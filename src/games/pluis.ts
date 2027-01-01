import type { Animal } from '../content/animals';
import { ALIKE, WOOLLY } from '../content/clouds';
import { t } from '../content/nl';
import { freePlay } from '../content/stage';
import { sound } from '../core/audio';
import { TypedWord } from '../core/typing';
import { animalMarkup } from '../ui/animals';
import { behind } from '../ui/backdrops';
import { heroMarkup, MOL } from '../ui/character';
import { markup, s, set, wordLabel } from '../ui/dom';
import { Choices, differentWords, near, type Option } from './choices';
import { cover, floatText, jolt, say, shuffled, zoom } from './fx';
import { H, W, type Game, type GameApi } from './types';

const ANIMALS = 5, NAMES = 3;
/** This many tufts stay until the name is right. */
const LAST = 2;
/** Seconds without a key before the right name gives itself away; wrong first letters do the same. */
const PATIENCE = 4, WRONG_STARTS = 2;
/** Seconds to look at an animal that came out. */
const LOOK = 2;
/** Animals named after one word of wool, for the prize. */
const SHARP = 3;
const WIDE = [230, 500, 770], SMALL = [296, 500, 704];
const TUFTS = Array.from({ length: 9 }, (_, i) => ({ x: (i % 3) * 66 - 66 + (i % 2) * 8, y: Math.floor(i / 3) * 58 - 62 + (i % 3) * 5 }));

interface Plate extends Option { /** Empty for a word of wool. */ name?: string; box: SVGGElement }

export function woolly(name: string): string {
  if (name === 'mol') return MOL;
  const as = WOOLLY[name]!.as;
  return as ? heroMarkup({ shape: as[0], color: as[1], eyes: 'rond', mouth: 'lach', hat: 'geen', extra: 'geen' }) : animalMarkup(name as Animal);
}

/** Pull the wool off and guess who is in it. Guessing early is allowed; no clock, no losing. */
export function pluis(api: GameApi): Game {
  const names = Object.keys(WOOLLY);
  const story = !freePlay(api.stage);
  // In the story the mole comes last: he wanted to come along too.
  const herd = shuffled(story ? names.filter((x) => x !== 'mol') : names).slice(0, story ? ANIMALS - 1 : ANIMALS);
  if (story) herd.push('mol');

  const animal = s('g'), wool = s('g');
  const ball = s('g', { transform: 'translate(500 182)' }, s('g', {}, animal, wool));
  const plates = s('g');
  const title = s('text', { x: 500, y: 40, class: 'big', 'font-size': 27 });
  const status = s('text', { x: 960, y: 44, class: 'big right', 'font-size': 32 });
  const backdrop = behind('wolken', 300);
  const el = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'field clouds' }, backdrop, ball, plates, title, status);

  const choices = new Choices<Plate>(api);
  let index = 0, pulled = 0, pulls = 0, mistakes = 0, early = 0, idle = 0, strays = 0, rest = 0, guessed = false, over = false, small = false, room = Infinity;
  let tufts: SVGGElement[] = [];
  const who = () => herd[index]!;
  const woolWord = () => choices.items.find((x) => !x.name);
  const size = () => (small ? 98 : 118);

  function plate(text: string, place: number, name?: string): Plate {
    const label = wordLabel(text, 0, 15, text.length > 7 ? 34 : 42);
    const half = name ? size() : Math.max(105, text.length * 15 + 30);
    const el = s('g', { class: 'jar' }, s('rect', { x: -half, y: -34, width: half * 2, height: 72, rx: 24, class: name ? 'plate' : 'plate wool' }), label.el);
    const box = s('g', { transform: name ? `translate(${(small ? SMALL : WIDE)[place]} 438)` : 'translate(500 344)' }, s('g', { class: 'pop-in' }, el));
    plates.append(box);
    return { word: new TypedWord(text), el, update: label.update, name, box };
  }

  /** In the story the new letters take turns, because the names hardly have any. */
  function woolText(taken: string[]): string {
    const letter = api.stage.newKeys[pulls % api.stage.newKeys.length] ?? '';
    let text = '';
    for (let i = 0; i < 40 && !(text && text.includes(letter)); i++) text = differentWords(api, 1, taken)[0]!.text;
    return text;
  }

  /** Wool first, because that one is suggested; without wool the choice is the player's. */
  function offer(wool: boolean): void {
    const others = choices.items.filter((x) => x.name);
    woolWord()?.box.remove();
    const items = wool ? [plate(woolText(others.map((x) => x.name!)), 0), ...others] : others;
    choices.secret = !wool;
    idle = strays = 0;
    choices.set(items);
    if (!wool) say(title, t.woolWho, room);
  }

  function nameIt(): void {
    const all = shuffled(names.filter((x) => x !== who()));
    const list = [who()];
    for (const x of all) if (list.length < NAMES && !list.some((y) => near(x[0]!, y[0]!) || ALIKE.some((pair) => pair.includes(x) && pair.includes(y)))) list.push(x);
    choices.items.push(...shuffled(list).map((x, i) => plate(x, i, x)));
    say(title, t.woolGuess, room);
  }

  function begin(): void {
    pulled = 0;
    guessed = false;
    choices.items = [];
    plates.replaceChildren();
    animal.replaceChildren(markup(woolly(who()), { transform: 'scale(1.75)' }));
    tufts = TUFTS.map(({ x, y }, i) => s('g', { class: 'tuft', transform: `translate(${x} ${y})` }, markup(`<path d="M-50 10Q-62-22-30-32Q-14-58 14-42Q46-48 48-14Q66 12 40 30Q22 54-6 40Q-40 46-50 10Z" fill="${i % 2 ? '#ffd9e8' : '#ffc0d9'}"/><path d="M-26-4Q-10-24 8-8T34 2M-22 18Q0 8 18 22" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`)));
    wool.replaceChildren(...tufts);
    jolt(ball.firstElementChild!, 'giggle');
    status.textContent = `${index + 1}/${ANIMALS}`;
    say(title, t.woolStart, room);
    offer(true);
  }

  function pull(): void {
    if (tufts.length <= LAST) return;
    const tuft = tufts.splice(Math.floor(Math.random() * tufts.length), 1)[0]!;
    tuft.classList.add('pulled');
    setTimeout(() => tuft.remove(), 500);
  }

  function help(): void {
    const right = choices.items.find((x) => x.name === who())!;
    choices.items = [right, ...choices.items.filter((x) => x !== right)];
    choices.secret = false;
    choices.refresh();
    right.box.classList.add('nudge');
  }

  function free(): void {
    if (pulled === 1 && !guessed) early++;
    tufts.forEach((x) => x.classList.add('pulled'));
    choices.set([]);
    plates.replaceChildren();
    say(title, '');
    jolt(ball.firstElementChild!, 'leap');
    floatText(el, `${who()}!`.toUpperCase(), 500, 320);
    sound.power();
    if (++index < ANIMALS) { rest = LOOK; return; }
    over = true;
    setTimeout(() => {
      wool.replaceChildren();
      animal.replaceChildren(...herd.map((x, i) => markup(woolly(x), { transform: `translate(${(i - 2) * 112} 60)` })));
    }, 900);
    api.finish(true, early >= SHARP ? ['sharp-eye'] : [], { pulls, mistakes, early, switches: choices.switches });
  }

  begin();
  return {
    el,
    fit(aspect) {
      const see = zoom(el, aspect, 190, 0, 620, 490, 0.5);
      small = !!aspect;
      cover(backdrop, 300, small ? see : undefined);
      set(status, small ? { x: see.right - 12, y: see.top + 36 } : { x: 960, y: 44 });
      room = small ? see.right - see.left - 30 : Infinity;
      set(title, { y: small && see.top < -40 ? -4 : 40 });
      say(title, title.getAttribute('data-text') ?? '', room);
      choices.items.filter((x) => x.name).forEach((x) => {
        // Where it was stays where it is, in the other width.
        const at = Number(/translate\((\d+)/.exec(x.box.getAttribute('transform')!)![1]);
        set(x.box, { transform: `translate(${(small ? SMALL : WIDE)[at < 400 ? 0 : at > 600 ? 2 : 1]} 438)` });
        set(x.el.firstElementChild!, { x: -size(), width: size() * 2 });
      });
    },
    get linger() { return over ? 3 : 1; },
    key(ch) {
      if (over || rest > 0 || ch === ' ') return;
      idle = 0;
      const { done, missed, lost, hit } = choices.key(ch);
      if (lost) { if (++strays >= WRONG_STARTS) help(); return; }
      if (missed) return jolt(ball.firstElementChild!, 'wobble');
      if (hit && !hit.name) pull();
      if (!done) return;
      if (!done.name) {
        pulled++;
        pulls++;
        sound.pop();
        if (pulled === 1) nameIt();
        return offer(tufts.length > LAST);
      }
      if (done.name === who()) return free();
      // A wrong guess is thinking, not typing.
      mistakes++;
      guessed = true;
      sound.laugh();
      jolt(ball.firstElementChild!, 'giggle');
      floatText(el, t.woolNo, 500, 300);
      done.box.remove();
      choices.set(choices.items.filter((x) => x !== done));
      if (!woolWord()) help();
    },
    tick(dt) {
      if (rest > 0) { if ((rest -= dt) <= 0) begin(); return; }
      if (over || !choices.secret || choices.items.some((x) => x.word.pos > 0)) return;
      if ((idle += dt) >= PATIENCE) help();
    },
  };
}
