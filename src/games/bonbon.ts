import { ANIMALS } from '../content/animals';
import { INGREDIENTS } from '../content/brew';
import { t } from '../content/nl';
import { freePlay } from '../content/stage';
import { FILLINGS, MORE_FILLINGS, RIBBONS } from '../content/volcano';
import { sound } from '../core/audio';
import { chooseTarget, TypedWord } from '../core/typing';
import { animalMarkup } from '../ui/animals';
import { behind } from '../ui/backdrops';
import { MOL } from '../ui/character';
import { markup, s, set, wordLabel } from '../ui/dom';
import { changeMind, near, type Option } from './choices';
import { cover, floatText, jolt, moveTo, pick, say, sayAgain, shuffled, zoom } from './fx';
import { H, W, type Game, type GameApi } from './types';

const GUESTS = 5, PER_GUEST = 2, TINS = 3;
/** Seconds without a key before the right tin starts to wiggle; this many wrong first letters do the same. */
const PATIENCE = 4, WRONG_STARTS = 2;
const WIDE = [230, 500, 770], SMALL = [294, 500, 706];

interface Tin extends Option { name: string; box: SVGGElement; back: SVGTextElement }

/** A bonbon bar: see what the animal wants, and find that word on a tin. No clock, no losing. */
export function bonbon(api: GameApi): Game {
  // The last guest is the frog, who likes everything: then the player decides.
  const guests = [...shuffled(ANIMALS.filter((a) => a !== 'kikker')).slice(0, GUESTS - 1), 'kikker' as const];
  const fillings: Record<string, string> = { ...FILLINGS };
  if (freePlay(api.stage)) for (const w of MORE_FILLINGS) fillings[w] = INGREDIENTS[w]!.icon;
  // Half of the orders practise the W.
  const all = shuffled(Object.keys(fillings));
  const orders = (GUESTS - 1) * PER_GUEST;
  const wanted = shuffled([...all.filter((w) => w.includes('w')).slice(0, orders / 2), ...all.filter((w) => !w.includes('w')).slice(0, orders / 2)]);

  const guestBox = s('g', { class: 'hopper slow' });
  const cloud = s('g');
  const backdrop = behind('mijn', 330);
  let small = false, width = W, seat = 170;
  const sweet = s('g', { transform: 'translate(700 262)' });
  const shelf = s('g');
  const status = s('text', { x: 960, y: 46, class: 'big right', 'font-size': 34 });
  const title = s('text', { x: 500, y: 46, class: 'big', 'font-size': 28 });
  const waiter = markup(MOL, { transform: 'translate(890 268) scale(1.1)' });
  const el = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'field volcano' }, backdrop, guestBox,
    waiter, s('rect', { x: -900, y: 316, width: 2800, height: 190, class: 'counter' }), s('path', { d: 'M-900 318H1900', class: 'counter-edge' }), sweet, cloud, shelf, title, status);

  let tins: Tin[] = [];
  let guest = 0, part = 0, idle = 0, helped = false, mistakes = 0, wrongStarts = 0, over = false;
  let inside: string[] = [];
  const free = () => guest === GUESTS - 1 && part < PER_GUEST;
  const goal = () => (part < PER_GUEST ? wanted[guest * PER_GUEST + part] : RIBBONS[guest]);

  function drawSweet(): void {
    sweet.replaceChildren(s('path', { d: 'M-74 50Q-84-44 0-48Q84-44 74 50Z', class: 'sweet' }), s('path', { d: 'M-88 50H88L70 66H-70Z', class: 'cup' }),
      ...inside.map((w, i) => s('text', { x: i ? 28 : -28, y: 24, 'font-size': 44, class: 'prop' }, fillings[w]!)));
  }

  function drawOrder(): void {
    cloud.replaceChildren(s('ellipse', { cx: 420, cy: 150, rx: 132, ry: 66, class: 'think' }), s('circle', { cx: 300, cy: 212, r: 15, class: 'think' }), s('circle', { cx: 272, cy: 238, r: 8, class: 'think' }),
      ...(guest < GUESTS - 1 ? wanted.slice(guest * PER_GUEST, (guest + 1) * PER_GUEST) : ['', '']).map((w, i) => s('g', { class: `order${i === part ? ' now' : i < part ? ' done' : ''}` },
        s('circle', { cx: 364 + i * 112, cy: 150, r: 46 }), s('text', { x: 364 + i * 112, y: 170, 'font-size': 58 }, i < part ? '✓' : fillings[w] ?? '❔'))));
  }

  function offer(): void {
    const words = [goal() ?? pick(all.filter((w) => !inside.includes(w)))];
    // Snow looks like ice, so those two are never on the shelf together.
    const alike = (a: string, b: string) => [a, b].sort().join() === 'ijs,sneeuw';
    if (part < PER_GUEST) for (const w of shuffled(all)) if (!inside.includes(w) && !words.some((o) => alike(o, w)) && words.length < TINS && !words.some((o) => near(o[0]!, w[0]!))) words.push(w);
    shelf.replaceChildren();
    tins = shuffled(words).map((name, i): Tin => {
      const label = wordLabel(name, 0, 18, 44);
      const back = s('text', { y: 26, 'font-size': 60, class: 'tin-back' }, fillings[name] ?? '');
      const el = s('g', { class: 'jar' }, s('rect', { x: small ? -99 : -118, y: -46, width: small ? 198 : 236, height: 100, rx: 24, class: words.length > 1 ? 'plate' : 'plate gold' }), label.el, back);
      const box = s('g', { transform: `translate(${words.length > 1 ? (small ? SMALL : WIDE)[i] : 500} 412)` }, el);
      shelf.append(box);
      return { word: new TypedWord(name), el, update: label.update, name, box, back };
    });
    idle = wrongStarts = 0;
    helped = part >= PER_GUEST || free();
    drawOrder();
    drawSweet();
    focus();
  }

  /** The picture is the task, so a key lights up only for a word that was started, or as help. */
  function focus(): void {
    const started = tins.find((x) => x.word.pos > 0);
    const shown = started ?? (helped ? tins.find((x) => free() || x.name === goal()) : undefined);
    tins.forEach((x) => { x.el.classList.toggle('now', x === shown); x.box.classList.toggle('nudge', helped && !started && x === shown && tins.length > 1 && !free()); });
    // Where the first letters are is no secret; which one is right, is.
    if (shown) api.expect(shown.word.next); else api.offer(tins.map((x) => x.word.next).join(''));
  }

  function welcome(): void {
    inside = [];
    say(title, guest === 0 ? t.barStart : guest === GUESTS - 1 ? t.barSurprise : '', width);
    guestBox.replaceChildren(markup(animalMarkup(guests[guest]!), { transform: 'scale(1.7)' }));
    guestBox.style.transition = 'none';
    moveTo(guestBox, -200, 250);
    void guestBox.getBoundingClientRect();
    guestBox.style.transition = '';
    moveTo(guestBox, seat, 250);
    status.textContent = `${guest + 1}/${GUESTS}`;
    offer();
  }

  welcome();
  return {
    el,
    fit(aspect) {
      const see = zoom(el, aspect, 188, 0, 624, 480, 0.75);
      small = !!aspect;
      width = small ? see.right - see.left - 190 : W;
      seat = small ? 272 : 170;
      cover(backdrop, 330, small ? see : undefined);
      waiter.classList.toggle('off', small);
      set(status, small ? { x: see.right - 16, y: 46 } : { x: 960, y: 46 });
      set(title, { x: small ? 470 : 500, y: small ? 34 : 46 });
      sayAgain(title, width);
      set(cloud, { transform: small ? 'translate(52 8) scale(.96)' : '' });
      set(sweet, { transform: small ? 'translate(715 262) scale(.95)' : 'translate(700 262)' });
      moveTo(guestBox, seat, 250);
      tins.forEach((x, i) => {
        if (shelf.childElementCount > 1) set(x.box, { transform: `translate(${(small ? SMALL : WIDE)[[...shelf.children].indexOf(x.box)] ?? i} 412)` });
        set(x.el.firstElementChild!, small ? { x: -99, width: 198 } : { x: -118, width: 236 });
      });
    },
    get linger() { return over ? 1.8 : 1; },
    key(ch) {
      if (over || ch === ' ') return;
      idle = 0;
      const started = tins.find((x) => x.word.pos > 0);
      const tin = chooseTarget(tins, ch) ?? changeMind(tins, ch);
      if (!tin) {
        // Choosing is part of the game: only a letter inside a word can be a typing mistake.
        if (started || tins.length === 1) api.miss((started ?? tins[0]!).word.next, ch);
        else if (++wrongStarts >= WRONG_STARTS && !helped) { helped = true; focus(); }
        return;
      }
      tin.word.type(ch);
      tin.update(tin.word.pos);
      api.hit(ch);
      if (!tin.word.done) return focus();
      const body = guestBox.firstElementChild!.firstElementChild!;
      if (!free() && tin.name !== goal()) {
        mistakes++;
        sound.laugh();
        jolt(guestBox.firstElementChild!, 'giggle');
        floatText(el, t.barOops, 420, 262);
        // The tin turns round and shows what is inside.
        tin.el.classList.add('turned');
        tins = tins.filter((x) => x !== tin);
        helped = true;
        return focus();
      }
      if (part < PER_GUEST) inside.push(tin.name);
      part++;
      if (part <= PER_GUEST) { sound.pop(); return offer(); }
      sound.power();
      jolt(body, 'pulse-once');
      floatText(el, t.barYum, 420, 230);
      part = 0;
      if (++guest < GUESTS) return welcome();
      over = true;
      title.textContent = '';
      shelf.replaceChildren();
      cloud.replaceChildren();
      guestBox.replaceChildren(...guests.map((g, i) => markup(animalMarkup(g), { transform: `translate(${i * 118 - 80} 10)` })));
      api.finish(true, mistakes ? [] : ['waiter'], { mistakes });
    },
    tick(dt) {
      if (over || helped || tins.some((x) => x.word.pos > 0)) return;
      if ((idle += dt) < PATIENCE) return;
      helped = true;
      focus();
    },
  };
}
