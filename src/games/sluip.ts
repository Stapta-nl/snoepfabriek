import { t } from '../content/nl';
import { sound } from '../core/audio';
import { TypedWord } from '../core/typing';
import { behind } from '../ui/backdrops';
import { heroMarkup, poesMarkup } from '../ui/character';
import { markup, s, set, wordLabel } from '../ui/dom';
import { nudged } from './choices';
import { cover, floatText, jolt, moveTo, shuffled, zoom } from './fx';
import { H, W, type Game, type GameApi } from './types';

const ROUNDS = 4, FLOOR = 352;
/** Seconds the cat looks after a comma, and seconds between two sentences: the hands rest. */
const WATCH = 1.5, SAFE = 1.6;
/** This many mistakes in one sentence and she says something. Nothing is lost. */
const CREAKS = 3;

/** Tiptoe past a sleeping cat: at a comma you hide, at a full stop you are safe. No clock, no losing. */
export function sluip(api: GameApi): Game {
  const lines = shuffled(api.stage.sentences!).slice(0, ROUNDS);
  const backdrop = behind('labyrint', FLOOR + 4);
  const asleep = markup(poesMarkup(false)), awake = markup(poesMarkup(true), { class: 'off' });
  const cat = s('g', {}, asleep, awake);
  const snore = s('text', { x: 78, y: -54, 'font-size': 26, class: 'big yawn' }, 'z z z');
  const catBox = s('g', { transform: `translate(620 ${FLOOR - 118}) scale(2.35)` }, cat, snore);
  const body = s('g', {}, markup(heroMarkup(api.profile.character), { transform: 'scale(.9)' }));
  const hero = s('g', { class: 'hopper' }, body);
  const pillars = s('g');
  const words = s('g');
  const count = s('text', { x: 960, y: 50, class: 'big right', 'font-size': 32 });
  const title = s('text', { x: 500, y: 50, class: 'big', 'font-size': 28 }, t.sneakStart);
  const el = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'field maze' }, backdrop, catBox, hero, pillars,
    s('path', { d: `M-900 ${FLOOR + 46}H1900V1100H-900Z`, class: 'maze-floor' }), words, count, title);

  let round = 0, word = new TypedWord(''), update = (_: number) => {}, creaks = 0, meows = 0, all = 0, rest = 0, over = false;
  /** Typed on while the cat was looking: until the next right letter, a wrong one is no mistake. */
  let ahead = false;
  let resting: 'watch' | 'safe' = 'safe', left = 0, room = W, small = false;

  /** The whole sentence is one walk from left to right. */
  const spot = (pos: number) => left + room * 0.09 + (pos / word.text.length) * room * 0.82;
  const walk = () => moveTo(hero, spot(word.pos), FLOOR - 8);
  const eyes = (open: boolean): void => { asleep.classList.toggle('off', open); awake.classList.toggle('off', !open); snore.classList.toggle('off', open); };

  /** A licorice pillar to hide behind, where each comma is. */
  function build(): void {
    pillars.replaceChildren(...[...word.text].flatMap((c, i) => (c === ',' ? [s('g', { transform: `translate(${spot(i + 2)} ${FLOOR + 50})` },
      markup('<path d="M-38 0Q-26-60-34-128H34Q26-60 38 0Z" fill="#75569b" stroke="#ff8fb3" stroke-width="5"/><path d="M-32-98H32M-30-66H30M-33-34H33" stroke="#ff8fb3" stroke-opacity=".5" stroke-width="7"/><path d="M-44-128H44V-146H-44Z" fill="#ff8fb3"/>'))] : [])));
  }

  function plate(): void {
    const text = word.text, size = Math.min(58, (room - 50) / (text.length * 0.56)), middle = left + room / 2;
    const label = wordLabel(text, middle, 450, size);
    const half = Math.min(room / 2 - 8, text.length * size * 0.29 + 36);
    words.replaceChildren(s('g', { class: 'now' }, s('rect', { x: middle - half, y: 404, width: half * 2, height: 74, rx: 28, class: 'plate' }), label.el));
    update = label.update;
    update(word.pos);
  }

  function start(): void {
    word = new TypedWord(lines[round]!);
    creaks = 0;
    hero.style.transition = 'none';
    walk();
    void hero.getBoundingClientRect();
    hero.style.transition = '';
    build();
    plate();
    count.textContent = `${round}/${ROUNDS}`;
    api.expect(word.next);
  }

  function pause(kind: typeof resting): void {
    resting = kind;
    rest = kind === 'watch' ? WATCH : SAFE;
    api.expect('');
  }

  start();
  return {
    el,
    fit(aspect) {
      const see = zoom(el, aspect, 190, 60, 620, 430, 0.85);
      small = !!aspect;
      left = see.left;
      room = see.right - see.left;
      cover(backdrop, FLOOR + 4, small ? see : undefined);
      set(catBox, { transform: small ? `translate(520 ${FLOOR - 104}) scale(2)` : `translate(620 ${FLOOR - 118}) scale(2.35)` });
      set(count, small ? { x: see.right - 14, y: see.top + 40 } : { x: 960, y: 50 });
      title.classList.toggle('off', small);
      if (over) return;
      walk();
      build();
      if (words.childElementCount) plate();
    },
    get linger() { return over ? 1.8 : 1; },
    key(ch) {
      if (over) return;
      // While she looks, nobody moves. Resting costs nothing, so neither does typing on.
      if (rest > 0) {
        if (resting === 'watch') { ahead = true; jolt(words.firstElementChild!, 'pulse-once'); }
        return;
      }
      if (ahead && ch !== word.next) return jolt(words.firstElementChild!, 'pulse-once');
      ahead = false;
      if (nudged(api, word, ch)) return jolt(words.firstElementChild!, 'pulse-once');
      const wanted = word.next;
      if (!word.type(ch)) {
        api.miss(wanted, ch);
        all++;
        jolt(cat, 'wobble');
        if (++creaks === CREAKS) { meows++; floatText(el, t.sneakMeow, small ? 520 : 620, 190); sound.laugh(); } else floatText(el, t.sneakCreak, spot(word.pos), FLOOR - 90);
        return;
      }
      api.hit(ch);
      update(word.pos);
      walk();
      title.textContent = '';
      if (word.done) {
        round++;
        count.textContent = `${round}/${ROUNDS}`;
        words.replaceChildren();
        floatText(el, t.sneakSafe, spot(word.pos), FLOOR - 120);
        sound.power();
        if (round < ROUNDS) return pause('safe');
        over = true;
        api.expect('');
        jolt(body, 'leap');
        return api.finish(true, meows ? [] : ['mouse'], { creaks: all, meows });
      }
      // The comma and its space are one movement, so she looks only after both.
      if (ch === ' ' && word.text[word.pos - 2] === ',') {
        eyes(true);
        body.classList.add('hiding');
        floatText(el, t.sneakStill, spot(word.pos), FLOOR - 150);
        return pause('watch');
      }
      api.expect(word.next);
    },
    tick(dt) {
      if (rest <= 0 || (rest -= dt) > 0) return;
      if (resting === 'safe') return start();
      eyes(false);
      body.classList.remove('hiding');
      api.expect(word.next);
    },
  };
}
