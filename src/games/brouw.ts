import { LEMONADE } from '../content/brew';
import { POTION } from '../content/labyrinth';
import { t } from '../content/nl';
import { sound } from '../core/audio';
import { TypedWord } from '../core/typing';
import { heroMarkup } from '../ui/character';
import { bottleMarkup, mix } from '../ui/bottle';
import { markup, s, set, wordLabel } from '../ui/dom';
import { Choices, near, type Option } from './choices';
import { jolt, moveTo, pick, say, sayAgain, shuffled, zoom } from './fx';
import { H, W, type Game, type GameApi } from './types';

const ROUNDS = 3;
const WIDE = [240, 500, 760], SMALL = [310, 500, 690];

interface Jar extends Option { box: SVGGElement; x: number }

/** Brew your own lemonade: choose, stir with a giggle spell, and give it a name. Everything is allowed. */
export function brouw(api: GameApi): Game {
  const { ingredients: INGREDIENTS, spells: SPELLS, first: FIRST_NAMES, last: LAST_NAMES, perRound: PER_ROUND, practise, favourite } = api.stage.potion ? POTION : LEMONADE;
  const hero = markup(heroMarkup(api.profile.character));
  const liquid = s('path', { d: 'M-130-60Q-65-76 0-60T130-60V70Q130 118 80 118H-80Q-130 118-130 70Z', class: 'liquid', fill: '#cfeef0' });
  const bubbles = s('g', {}, ...Array.from({ length: 9 }, (_, i) => s('circle', { cx: i * 27 - 108, cy: 90, r: 5 + (i * 7) % 6, class: 'fizz', style: `animation-delay:${(i * 0.37) % 2}s` })));
  const spoon = s('g', { class: 'spoon' }, s('path', { d: 'M0-170V40', stroke: '#fff6dc', 'stroke-width': 12, 'stroke-linecap': 'round' }));
  const kettle = s('g', { transform: 'translate(500 345)' }, spoon, liquid, bubbles,
    s('path', { d: 'M-146-96V70Q-146 134-84 134H84Q146 134 146 70V-96', fill: 'none', stroke: '#8fa7ab', 'stroke-width': 16, 'stroke-linecap': 'round' }));
  const shelf = s('g');
  const title = s('text', { x: 500, y: 42, class: 'big', 'font-size': 30 });
  const bottle = s('g', { transform: 'translate(830 380)' });
  const heroBox = s('g', { transform: 'translate(170 382) scale(1.25)' }, hero);
  let small = false, width = W;
  const el = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'field brewery' }, s('path', { d: 'M-900 440H1900V500H-900Z', class: 'ground' }),
    kettle, heroBox, shelf, title, bottle);

  const choices = new Choices<Jar>(api);
  const parts: string[] = [];
  const names: string[] = [];
  let step: 'add' | 'stir' | 'first' | 'last' = 'add', over = false;

  const placeOf = (i: number, of: number) => (of === 1 ? 500 : of === 2 ? (small ? [377, 623] : [360, 640])[i]! : (small ? SMALL : WIDE)[i]!);

  const halfOf = (text: string, of: number) => Math.max(small ? 91 : 112, text.length * (small && of > 2 ? 7.5 : 11) + 24);

  function show(words: string[], icon: (w: string) => string): void {
    shelf.replaceChildren();
    choices.set(words.map((text, i): Jar => {
      const word = new TypedWord(text);
      const label = wordLabel(text, 0, icon(text) ? 44 : 12, text.length > 7 ? 30 : 36);
      const half = halfOf(text, words.length);
      const el = s('g', { class: 'jar' }, s('rect', { x: -half, y: -56, width: half * 2, height: 118, rx: 28, class: 'plate' }), s('text', { y: 4, 'font-size': 46, 'text-anchor': 'middle' }, icon(text)), label.el);
      const box = s('g', { class: 'slide' }, el);
      const x = placeOf(i, words.length);
      moveTo(box, x, 122);
      shelf.append(box);
      return { word, el, update: label.update, box, x };
    }));
  }

  /** Words with different first letters; the first practises what this round is about. */
  function ingredients(): string[] {
    const free = shuffled(Object.keys(INGREDIENTS)).filter((w) => !parts.includes(w));
    const list = [free.find((w) => practise[Math.floor(parts.length / PER_ROUND)]!.test(w)) ?? free[0]!];
    for (const w of free) if (list.length < 3 && !list.some((o) => near(o[0]!, w[0]!))) list.push(w);
    return list;
  }

  function pair(list: string[]): string[] {
    const first = list.find((w) => w === favourite) ?? pick(list);
    return [first, pick(list.filter((w) => !near(w[0]!, first[0]!)))];
  }

  function next(): void {
    if (step === 'add') { say(title, t.brewAdd, width); show(ingredients(), (w) => INGREDIENTS[w]!.icon); }
    if (step === 'stir') { say(title, api.stage.potion ? t.potionStir : t.brewStir, width); show([pick(SPELLS)], () => '🥄'); }
    if (step === 'first') { say(title, api.stage.potion ? t.potionName : t.brewName, width); show(pair(FIRST_NAMES), () => ''); }
    if (step === 'last') { say(title, `${names[0]} ...`, width); show(pair(LAST_NAMES), () => ''); }
  }
  next();

  return {
    el,
    fit(aspect) {
      const see = zoom(el, aspect, 212, -14, 576, 504, 0.3);
      small = !!aspect;
      width = see.right - see.left - 20;
      set(title, { y: small ? 22 : 42 });
      sayAgain(title, width);
      set(heroBox, { transform: small ? 'translate(286 396) scale(1.1)' : 'translate(170 382) scale(1.25)' });
      set(bottle, { transform: small ? 'translate(715 380)' : 'translate(830 380)' });
      choices.items.forEach((o, i) => { o.x = placeOf(i, choices.items.length); moveTo(o.box, o.x, 122); const half = halfOf(o.word.text, choices.items.length); set(o.el.firstElementChild!, { x: -half, width: half * 2 }); });
    },
    get linger() { return over ? 3 : 1; },
    key(ch) {
      if (over) return;
      // The space bar is new here: a wrong or forgotten space is no mistake, the key just lights up.
      const space = choices.items.some((x) => x.word.next === ' ' && x.word.pos > 0);
      if (space !== (ch === ' ')) return;
      const { done, hit } = choices.key(ch);
      if (hit && step === 'stir') jolt(spoon, 'stirring');
      if (!done) return;
      const text = done.word.text;
      if (step === 'add') {
        parts.push(text);
        // The jar falls into the kettle while the next ones appear.
        el.append(done.box);
        moveTo(done.box, 500, 330, ' scale(.2)');
        setTimeout(() => done.box.remove(), 420);
        liquid.style.fill = mix(parts);
        jolt(kettle.lastElementChild!, 'pulse-once');
        sound.splash();
        if (parts.length % PER_ROUND === 0) step = 'stir';
      } else if (step === 'stir') {
        sound.power();
        jolt(hero, 'sing');
        step = parts.length >= ROUNDS * PER_ROUND ? 'first' : 'add';
      } else {
        names.push(text);
        if (step === 'last') {
          over = true;
          const brew = { name: names.join(' '), parts };
          say(title, `“${brew.name}”`, width);
          shelf.replaceChildren();
          bottle.append(markup(bottleMarkup(parts), { class: 'pop-in' }));
          jolt(hero, pick(['float-up', 'glowing', 'burp']));
          api.keepBrew(brew);
          return api.finish(true);
        }
        step = 'last';
      }
      next();
    },
    tick() {},
  };
}
