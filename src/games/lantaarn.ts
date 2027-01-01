import { t } from '../content/nl';
import type { Actor, Backdrop } from '../content/story';
import { inRound } from '../content/stage';
import { sound } from '../core/audio';
import { behind } from '../ui/backdrops';
import { actorMarkup, heroMarkup, PORTRAITS } from '../ui/character';
import { markup, s, set as attrs, wordLabel } from '../ui/dom';
import { TypedWord } from '../core/typing';
import { Choices, differentWords, type Option } from './choices';
import { cover, floatText, jolt, moveTo, pick, shuffled, zoom, type View } from './fx';
import { H, W, type Game, type GameApi } from './types';

const SPOTS = Array.from({ length: 12 }, (_, i) => ({ x: 130 + (i % 4) * 245 + (Math.floor(i / 4) % 2) * 20, y: 115 + Math.floor(i / 4) * 145 }));
/** Turned a quarter for a small screen: three wide and four high. Neighbours stay neighbours, so warm and cold still fit. */
const SMALL_SPOTS = SPOTS.map((_, i) => ({ x: 302 + Math.floor(i / 4) * 198, y: 92 + (i % 4) * 112 }));
/** Most friends are about as big as the hero. */
const FRIEND_SIZE: Partial<Record<Actor, string>> = { kleurvlek: 'scale(.4)' };
const VISIBLE = 5, REACH = 135;
/** In the Bezorgronde there is another dark picture, with fewer things, until this many letters were typed; after so many seconds to look. */
const ROUND_LETTERS = 60, NEXT_PIECES = 2, LOOK = 2;
const TREASURES = ['🍭', '🧁', '🍩', '🍪', '🍫', '🍓', '🔔', '🎁'];

/** The photo from the mine: Dora, and somebody whose face is gone. */
const photo = () => s('g', { transform: 'translate(500 250)' }, markup(`<g transform="rotate(-4)"><rect x="-190" y="-150" width="380" height="300" rx="12" fill="#fff6dc" stroke="#2a1430" stroke-width="5"/><rect x="-168" y="-128" width="336" height="230" fill="#ffc2a0"/><g transform="translate(-82 34) scale(1.25)">${PORTRAITS.karamel}</g><g transform="translate(84 34) scale(1.25)"><path d="M-46 54Q-40 18 0 18Q40 18 46 54Z" fill="#4aa8ff" stroke="#2a1430" stroke-width="4"/><path d="M-22 54V24H22V54Z" fill="#fff"/><path d="M-34-12Q-30-44 0-42Q32-46 34-8Q22 4 26 16Q6 28-4 20Q-26 28-24 8Q-40 4-34-12Z" fill="#fff6dc"/><path d="M44 50V6" stroke="#8fa7ab" stroke-width="6" stroke-linecap="round"/><ellipse cx="44" cy="-4" rx="9" ry="13" fill="#d9e6ea" stroke="#2a1430" stroke-width="3"/></g><path d="M-168-20L-60 10L20-40L168-10M-40-128L-20 10L10 102" stroke="#2a1430" stroke-opacity=".25" stroke-width="3" fill="none"/></g>`, { class: 'pop-in' }));

interface Spot extends Option { i: number; box: SVGGElement }

/** Search a dark picture with a lantern. Its glow tells how close the next find is. */
export function lantaarn(api: GameApi): Game {
  const story = api.stage.pieces;
  /** In the tower the finds are friends: once the light falls on somebody, call the name. */
  const friends = api.stage.friends;
  const pieces = friends?.map((x) => x.name) ?? story ?? shuffled(TREASURES).slice(0, 4);
  const hide = (things: string[]) => new Map(shuffled(SPOTS.map((_, i) => i)).slice(0, things.length).map((spot, n) => [spot, things[n]!]));
  let hidden = hide(pieces);
  const visited = new Set<number>();
  const anywhere = () => pick(['hal', 'machine', 'siroop', 'band', 'steiger', 'moeras', 'brouwerij', 'vulkaan', 'mijn'] as const);
  const set: Backdrop = friends ? 'toren' : story ? api.stage.scene : anywhere();

  // The dark layer has a hole for every place that was lit.
  const id = `dark${Math.random().toString(36).slice(2)}`;
  const holes = s('g', { fill: '#000' });
  const mask = s('mask', { id }, s('rect', { x: -900, y: -H, width: 2800, height: 3 * H, fill: '#fff' }), holes);
  const dark = s('rect', { x: -900, y: -H, width: 2800, height: 3 * H, fill: '#06121a', mask: `url(#${id})`, class: 'darkness' });
  let backdrop = behind(set, 424, '');
  const picture = s('g', {}, backdrop);
  if (story && set === 'mijn') picture.append(markup(actorMarkup('mol', api.profile.character), { transform: 'translate(760 366) scale(1.4)', class: 'asleep' }), s('text', { x: 820, y: 270, 'font-size': 60 }, '💤'), s('text', { x: 300, y: 400, 'font-size': 90 }, '⛏️'));
  else if (story) picture.append(markup(actorMarkup('drop', api.profile.character), { transform: 'translate(760 360) scale(1.5)' }), markup(actorMarkup('reiger', api.profile.character), { transform: 'translate(330 358) scale(1.3)' }), s('text', { x: 820, y: 270, 'font-size': 60 }, '💤'));
  const finds = s('g');
  const words = s('g');
  const glow = s('circle', { r: 58, class: 'lamp-glow' });
  const hero = markup(heroMarkup(api.profile.character));
  const lamp = s('g', { class: 'hopper' }, glow, s('g', { transform: 'scale(.62)' }, hero), s('text', { x: 24, y: 16, 'font-size': 38 }, '🏮'));
  const status = s('text', { x: 500, y: 34, class: 'big', 'font-size': 26 });
  const el = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'field' }, s('defs', {}, mask), picture, dark, finds, lamp, words, status);

  const choices = new Choices<Spot>(api);
  let calling: Spot | undefined;
  let found = 0, letters = 0, looked = 0, rest = 0, over = false, at: number | undefined;
  let small: View | undefined;
  let places = SPOTS;
  /** Moves everything that belongs to a place, when the phone is turned. */
  const pinned: [node: SVGElement, spot: number, dx: number, dy: number][] = [];
  const pin = <T extends SVGElement>(node: T, spot: number, dx = 0, dy = 0): T => {
    pinned.push([node, spot, dx, dy]);
    attrs(node, { transform: `translate(${places[spot]!.x + dx} ${places[spot]!.y + dy})` });
    return node;
  };
  moveTo(lamp, 500, 455);

  const heat = (i: number): 0 | 1 | 2 => {
    const near = Math.min(...[...hidden.keys()].filter((h) => !visited.has(h)).map((h) => Math.hypot(SPOTS[h]!.x - SPOTS[i]!.x, SPOTS[h]!.y - SPOTS[i]!.y)));
    return near < 260 ? 2 : near < 400 ? 1 : 0;
  };

  const halfOf = (text: string) => (places === SPOTS ? 34 + text.length * 10 : text.length > 7 ? 95 : 28 + text.length * 9.5);

  function offer(): void {
    const old = choices.items.filter((o) => !visited.has(o.i));
    const free = shuffled(SPOTS.map((_, i) => i).filter((i) => !visited.has(i) && !old.some((o) => o.i === i)));
    const fresh = free.slice(0, VISIBLE - old.length);
    const typed = differentWords(api, fresh.length, old.map((o) => o.word.text), friends ? api.nextName : api.nextWord);
    choices.set([...old, ...fresh.map((i, n): Spot => {
      const word = typed[n]!;
      const label = wordLabel(word.text, 0, 11, word.text.length > 7 ? 30 : 32);
      const half = halfOf(word.text);
      const el = s('g', { class: 'spot' }, s('rect', { x: -half, y: -26, width: half * 2, height: 52, rx: 26, class: 'plate' }), label.el);
      const box = pin(s('g', {}, el), i);
      words.append(box);
      return { word, el, update: label.update, i, box };
    })]);
  }

  /** One plate with the name of the friend in the light. */
  function call(i: number, name: string): void {
    const word = new TypedWord(name), label = wordLabel(name, 0, 13, 40), half = 40 + name.length * 12;
    const el = s('g', { class: 'spot' }, s('rect', { x: -half, y: -32, width: half * 2, height: 64, rx: 28, class: 'plate gold' }), label.el);
    const box = pin(s('g', {}, el), i, 0, places[i]!.y > 300 ? -86 : 84);
    words.append(box);
    resting = choices.items;
    resting.forEach((o) => o.box.classList.add('off'));
    calling = { word, el, update: label.update, i, box };
    choices.set([calling]);
  }
  /** The names that wait while a friend is called. */
  let resting: Spot[] = [];

  const tell = (text: string) => { status.textContent = `${text}   ${found}/${hidden.size}`; };
  tell(friends ? t.lampWho : t.lampStart);
  offer();

  return {
    el,
    fit(aspect) {
      const see = zoom(el, aspect, 200, 0, 600, 492, 0.4);
      places = aspect ? SMALL_SPOTS : SPOTS;
      small = aspect ? see : undefined;
      cover(backdrop, 424, small);
      [...choices.items, ...resting].filter((o) => o !== calling).forEach((o) => { const half = halfOf(o.word.text); attrs(o.el.firstElementChild!, { x: -half, width: half * 2 }); });
      pinned.forEach(([node, spot, dx, dy]) => attrs(node, { transform: `translate(${places[spot]!.x + dx} ${places[spot]!.y + dy})` }));
      if (at !== undefined) moveTo(lamp, places[at]!.x, places[at]!.y + 18);
    },
    get linger() { return over ? 3.5 : 1; },
    key(ch) {
      if (over || rest > 0 || ch === ' ') return;
      const { done, hit } = choices.key(ch);
      if (hit) letters++;
      if (!done) return;
      if (done === calling) {
        done.box.remove();
        calling = undefined;
        found++;
        sound.talk(friends!.find((x) => x.name === done.word.text)!.who);
        jolt(finds.lastElementChild!.firstElementChild!, 'burp');
        if (found >= hidden.size) return finish();
        resting.forEach((o) => o.box.classList.remove('off'));
        choices.items = resting;
        warm(done.i);
        return offer();
      }
      const { x, y } = places[done.i]!;
      at = done.i;
      visited.add(done.i);
      done.box.remove();
      moveTo(lamp, x, y + 18);
      holes.append(pin(s('g', {}, s('circle', { r: REACH, class: 'hole' })), done.i));
      const piece = hidden.get(done.i);
      if (piece && friends) {
        sound.power();
        finds.append(pin(s('g', {}, s('g', {}, s('g', { class: 'pop-in' }, markup(actorMarkup(friends.find((x) => x.name === piece)!.who, api.profile.character), { transform: FRIEND_SIZE[friends.find((x) => x.name === piece)!.who] ?? 'scale(.8)' })))), done.i, 74, -14));
        choices.items = choices.items.filter((o) => o !== done);
        tell(t.lampCall);
        return call(done.i, piece);
      }
      if (piece) {
        found++;
        sound.power();
        finds.append(pin(s('g', {}, s('text', { 'font-size': 62, 'text-anchor': 'middle', class: 'prop' }, piece)), done.i, 62, -30));
        floatText(el, t.lampFound, x, y - 30);
      } else sound.pop();
      if (found >= hidden.size) return finish();
      warm(done.i);
      offer();
    },
    tick(dt) { if (rest > 0 && (rest -= dt) <= 0) again(); },
  };

  function warm(i: number): void {
    const warmth = heat(i);
    glow.setAttribute('class', `lamp-glow heat${warmth}`);
    tell(t.lampHeat[warmth]!);
  }

  /** The next dark picture of a round. */
  function again(): void {
    hidden = hide(shuffled(TREASURES).slice(0, NEXT_PIECES));
    visited.clear();
    found = 0;
    at = undefined;
    pinned.length = 0;
    holes.replaceChildren();
    finds.replaceChildren();
    const next = behind(anywhere(), 424, '');
    backdrop.replaceWith(next);
    backdrop = next;
    cover(backdrop, 424, small);
    dark.classList.remove('gone');
    moveTo(lamp, 500, 455);
    glow.setAttribute('class', 'lamp-glow');
    tell(t.lampStart);
    offer();
  }

  function finish(): void {
    looked += visited.size;
    over = !inRound(api.stage) || letters >= ROUND_LETTERS;
    tell(t.lampDone);
    words.replaceChildren();
    dark.classList.add('gone');
    jolt(hero, 'sing');
    if (!over) { rest = LOOK; choices.set([]); return; }
    if (set === 'mijn' && story) {
      tell(t.lampPhoto);
      lamp.remove();
      el.querySelectorAll('.float-text').forEach((x) => x.remove());
      finds.replaceChildren(photo());
    }
    api.finish(true, [], { spots: looked });
  }
}
