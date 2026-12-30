import { t } from '../content/nl';
import type { Backdrop } from '../content/story';
import { sound } from '../core/audio';
import { behind } from '../ui/backdrops';
import { actorMarkup, heroMarkup } from '../ui/character';
import { markup, s, wordLabel } from '../ui/dom';
import { Choices, differentWords, type Option } from './choices';
import { floatText, jolt, moveTo, pick, shuffled } from './fx';
import { H, W, type Game, type GameApi } from './types';

const SPOTS = Array.from({ length: 12 }, (_, i) => ({ x: 130 + (i % 4) * 245 + (Math.floor(i / 4) % 2) * 20, y: 115 + Math.floor(i / 4) * 145 }));
const VISIBLE = 5, REACH = 135;
const TREASURES = ['🍭', '🧁', '🍩', '🍪', '🍫', '🍓', '🔔', '🎁'];

interface Spot extends Option { i: number; box: SVGGElement }

/** Search a dark picture with a lantern. Its glow tells how close the next find is. */
export function lantaarn(api: GameApi): Game {
  const story = api.stage.pieces;
  const pieces = story ?? shuffled(TREASURES).slice(0, 4);
  const hidden = new Map(shuffled(SPOTS.map((_, i) => i)).slice(0, pieces.length).map((spot, n) => [spot, pieces[n]!]));
  const visited = new Set<number>();
  const set: Backdrop = story ? 'steiger' : pick(['hal', 'machine', 'siroop', 'band', 'steiger', 'moeras', 'brouwerij'] as const);

  // The dark layer has a hole for every place that was lit.
  const id = `dark${Math.random().toString(36).slice(2)}`;
  const holes = s('g', { fill: '#000' });
  const mask = s('mask', { id }, s('rect', { x: -900, width: 2800, height: H, fill: '#fff' }), holes);
  const dark = s('rect', { x: -900, width: 2800, height: H, fill: '#06121a', mask: `url(#${id})`, class: 'darkness' });
  const picture = s('g', {}, behind(set, 424, ''));
  if (story) picture.append(markup(actorMarkup('drop', api.profile.character), { transform: 'translate(760 360) scale(1.5)' }), markup(actorMarkup('reiger', api.profile.character), { transform: 'translate(330 358) scale(1.3)' }), s('text', { x: 820, y: 270, 'font-size': 60 }, '💤'));
  const finds = s('g');
  const words = s('g');
  const glow = s('circle', { r: 58, class: 'lamp-glow' });
  const hero = markup(heroMarkup(api.profile.character));
  const lamp = s('g', { class: 'hopper' }, glow, s('g', { transform: 'scale(.62)' }, hero), s('text', { x: 24, y: 16, 'font-size': 38 }, '🏮'));
  const status = s('text', { x: 500, y: 34, class: 'big', 'font-size': 26 });
  const el = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'field' }, s('defs', {}, mask), picture, dark, finds, lamp, words, status);

  const choices = new Choices<Spot>(api);
  let found = 0, over = false;
  moveTo(lamp, 500, 455);

  const heat = (i: number): 0 | 1 | 2 => {
    const near = Math.min(...[...hidden.keys()].filter((h) => !visited.has(h)).map((h) => Math.hypot(SPOTS[h]!.x - SPOTS[i]!.x, SPOTS[h]!.y - SPOTS[i]!.y)));
    return near < 260 ? 2 : near < 400 ? 1 : 0;
  };

  function offer(): void {
    const old = choices.items.filter((o) => !visited.has(o.i));
    const free = shuffled(SPOTS.map((_, i) => i).filter((i) => !visited.has(i) && !old.some((o) => o.i === i)));
    const fresh = free.slice(0, VISIBLE - old.length);
    const typed = differentWords(api, fresh.length, old.map((o) => o.word.text));
    choices.set([...old, ...fresh.map((i, n): Spot => {
      const word = typed[n]!;
      const label = wordLabel(word.text, 0, 11, word.text.length > 7 ? 26 : 32);
      const half = 34 + word.text.length * 10;
      const el = s('g', { class: 'spot' }, s('rect', { x: -half, y: -26, width: half * 2, height: 52, rx: 26, class: 'plate' }), label.el);
      const box = s('g', { transform: `translate(${SPOTS[i]!.x} ${SPOTS[i]!.y})` }, el);
      words.append(box);
      return { word, el, update: label.update, i, box };
    })]);
  }

  const tell = (text: string) => { status.textContent = `${text}   ${found}/${pieces.length}`; };
  tell(t.lampStart);
  offer();

  return {
    el,
    get linger() { return over ? 3.5 : 1; },
    key(ch) {
      if (over || ch === ' ') return;
      const { done } = choices.key(ch);
      if (!done) return;
      const { x, y } = SPOTS[done.i]!;
      visited.add(done.i);
      done.box.remove();
      moveTo(lamp, x, y + 18);
      holes.append(s('circle', { cx: x, cy: y, r: REACH, class: 'hole' }));
      const piece = hidden.get(done.i);
      if (piece) {
        found++;
        sound.power();
        finds.append(s('g', { transform: `translate(${x + 62} ${y - 30})` }, s('text', { 'font-size': 62, 'text-anchor': 'middle', class: 'prop' }, piece)));
        floatText(el, t.lampFound, x, y - 30);
      } else sound.pop();
      if (found >= pieces.length) {
        over = true;
        tell(t.lampDone);
        words.replaceChildren();
        dark.classList.add('gone');
        jolt(hero, 'sing');
        return api.finish(true, [], { spots: visited.size });
      }
      const warmth = heat(done.i);
      glow.setAttribute('class', `lamp-glow heat${warmth}`);
      tell(t.lampHeat[warmth]!);
      offer();
    },
    tick() {},
  };
}
