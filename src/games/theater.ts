import { t } from '../content/nl';
import { DOES, WHERE, WHO } from '../content/volcano';
import { sound } from '../core/audio';
import { TypedWord } from '../core/typing';
import { animalMarkup } from '../ui/animals';
import { actorMarkup, heroMarkup, MOL } from '../ui/character';
import { markup, s, set, wordLabel } from '../ui/dom';
import { Choices, near, type Option } from './choices';
import { floatText, jolt, moveTo, shuffled, zoom } from './fx';
import { H, W, type Game, type GameApi } from './types';

type Step = 'who' | 'does' | 'where';
const ACTS: Step[][] = [['who', 'does'], ['who', 'does', 'where'], ['who', 'does', 'where']];
/** Seconds to look at an act before the next one: rest for the hands, and time to laugh. */
const REST = 3;
const SHAPES: Record<string, string> = { kat: 'sinaas', hond: 'cacao', uil: 'bosbes', konijn: 'framboos' };

function drawing(name: string, api: GameApi): string {
  if (name === 'held') return heroMarkup(api.profile.character);
  if (name === 'mol') return MOL;
  const color = SHAPES[name];
  return color ? heroMarkup({ shape: name, color, eyes: 'blij', mouth: 'grijns', hat: 'geen', extra: 'geen' }) : animalMarkup(name as never);
}

interface Plate extends Option { text: string }

/** Type a silly sentence, part by part, and the animals act it out. No clock, no losing. */
export function theater(api: GameApi): Game {
  const actor = s('g', { class: 'hopper slow' });
  const props = s('g');
  const front_ = s('g');
  const plates = s('g');
  const line = s('text', { x: 500, y: 92, class: 'big', 'font-size': 38 });
  const task = s('text', { x: 500, y: 368, class: 'big', 'font-size': 24 }, t.playStart);
  const caption = s('rect', { x: 180, y: 56, width: 640, height: 54, rx: 20, class: 'caption' });
  const dora = markup(actorMarkup('karamel', api.profile.character)), mole = markup(MOL), hero = markup(heroMarkup(api.profile.character));
  const curtain = (x: number, flip: number) => `<path transform="translate(${x} 0) scale(${flip} 1)" d="M0 0H150Q130 170 60 210Q90 270 60 340H0Z" fill="#ff4f79" stroke="#2a1430" stroke-width="5"/><path transform="translate(${x} 0) scale(${flip} 1)" d="M46 20Q48 130 30 200M98 20Q92 120 50 190" stroke="#c02456" stroke-width="7" fill="none"/>`;
  const curtains = markup(curtain(110, 1) + curtain(890, -1));
  // The curtains blow in the wind, so their place is set by a wrapper.
  const curtainBox = s('g', {}, curtains);
  const heroSeat = s('g', { transform: 'translate(120 312) scale(.85)' }, hero), doraSeat = s('g', { transform: 'translate(942 306)' }, dora), moleSeat = s('g', { transform: 'translate(50 316) scale(.75)' }, mole);
  /** On a small screen the two choices stand below each other. */
  let small = false;
  const plateAt = (i: number) => (small ? `translate(500 ${428 + i * 90})` : `translate(${i ? 738 : 262} 432)`);
  const el = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'field volcano' },
    markup(`<path d="M-900 0H1900V340H-900Z" fill="#43235c"/><path d="M120 0H880V340H120Z" fill="#ffb86b"/><path d="M120 250Q300 190 500 240T880 230V340H120Z" fill="#ff8a5c"/><circle cx="700" cy="140" r="34" fill="#fff6dc"/><path d="M-900 290H1900V340H-900Z" fill="#a96340"/>`),
    props, actor, front_, curtainBox, markup('<path d="M100-10H900V34Q867 66 833 34T767 34T700 34T633 34T567 34T500 34T433 34T367 34T300 34T233 34T167 34T100 34Z" fill="#ff4f79" stroke="#2a1430" stroke-width="5"/>'),
    heroSeat, doraSeat, moleSeat,
    caption, line, task, plates);

  const choices = new Choices<Plate>(api);
  const used = new Set<string>();
  let act = 0, step = 0, said: string[] = [], over = false, rest = 0;
  const play: string[] = [];

  /** Two parts that start with letters far enough apart, and that were not on stage yet. */
  function pair(list: string[], start = ''): string[] {
    // The hero is kept for the last act, so that it is always there.
    const free = shuffled(list.filter((x) => !used.has(x) && (x !== 'jouw held' || act === ACTS.length - 1)));
    const first = free.find((x) => x.startsWith(start))!;
    return [first, free.find((x) => !near(x[0]!, first[0]!))!];
  }

  function offer(): void {
    const kind = ACTS[act]![step]!;
    const last = step === ACTS[act]!.length - 1;
    const list = kind === 'who' ? Object.keys(WHO) : kind === 'does' ? Object.keys(DOES) : Object.keys(WHERE);
    plates.replaceChildren();
    // Act 1 suggests an M, act 2 a J with O, U and W. In the last act the player's own hero can join.
    choices.set(pair(list, kind === 'who' ? ['m', 'jouw', 'jouw held'][act] : '').map((text, i): Plate => {
      // The space belongs to the part, so the thumb types it before the next choice.
      const word = new TypedWord(last ? text : `${text} `);
      const label = wordLabel(word.text, 0, 15, text.length > 14 && !small ? 36 : 44);
      const el = s('g', { class: 'jar' }, s('rect', { x: -225, y: -42, width: 450, height: 84, rx: 28, class: 'plate' }), label.el);
      plates.append(s('g', { transform: plateAt(i) }, el));
      return { word, el, update: label.update, text };
    }));
  }

  /** The part that was typed happens on stage. */
  function perform(text: string): void {
    const kind = ACTS[act]![step]!;
    if (kind === 'who') {
      props.replaceChildren();
      front_.replaceChildren();
      curtains.removeAttribute('class');
      // Nobody sits in the audience and stands on stage at the same time.
      mole.classList.toggle('off', WHO[text] === 'mol');
      hero.classList.toggle('off', WHO[text] === 'held');
      actor.replaceChildren(s('g', { transform: 'scale(1.25)' }, s('g', {}, markup(drawing(WHO[text]!, api)))));
      actor.style.transition = 'none';
      moveTo(actor, -120, 232);
      void actor.getBoundingClientRect();
      actor.style.transition = '';
      moveTo(actor, 400, 232);
      sound.pop();
    } else if (kind === 'does') {
      actor.firstElementChild!.firstElementChild!.setAttribute('class', `does ${text}`);
      actor.firstElementChild!.append(s('text', { x: 58, y: -34, 'font-size': 40, class: 'joins' }, DOES[text]!));
      if (text === 'niest') curtains.setAttribute('class', 'blown');
      sound.splash();
    } else {
      const { icon, x, y, front, orbit } = WHERE[text]!;
      (front ? front_ : props).append(s('text', { x: 500 + x, y: 232 + y, 'font-size': 116, class: 'prop' }, icon));
      if (orbit) actor.firstElementChild!.append(s('g', { class: 'orbit' }, ...actor.firstElementChild!.childNodes));
      moveTo(actor, 500, 232);
      sound.power();
    }
  }

  function applause(): void {
    sound.laugh();
    [dora, hero, mole].forEach((x) => jolt(x, 'burp'));
    for (let i = 0; i <= act * 2 + 1; i++) floatText(el, ['🌹', '🌷', '👏', '🌼'][i % 4]!, 300 + i * 80, 230 - (i % 2) * 40);
  }

  offer();
  return {
    el,
    fit(aspect) {
      const see = zoom(el, aspect, 200, -8, 600, 572, 0.3);
      small = !!aspect;
      set(curtainBox, { transform: small ? 'translate(125 0) scale(.75 1)' : '' });
      set(heroSeat, { transform: small ? 'translate(252 318) scale(.7)' : 'translate(120 312) scale(.85)' });
      set(doraSeat, { transform: small ? 'translate(752 312) scale(.75)' : 'translate(942 306)' });
      set(moleSeat, { transform: small ? 'translate(330 326) scale(.55)' : 'translate(50 316) scale(.75)' });
      set(line, { 'font-size': small ? 33 : 38 });
      set(task, { 'font-size': small ? 30 : 24, y: small ? 372 : 368 });
      set(caption, small ? { x: see.middle - 290, width: 580 } : { x: 180, width: 640 });
      if (!over) [...plates.children].forEach((x, i) => { set(x, { transform: plateAt(i) }); if (small) x.querySelector('.word')!.setAttribute('font-size', '44'); });
    },
    get linger() { return over ? 4.5 : 1; },
    key(ch) {
      if (over || rest > 0) return;
      // As in the brewery, a wrong or forgotten space is no mistake: the key just lights up.
      const space = choices.items.some((x) => x.word.pos > 0 && x.word.next === ' ');
      if (space !== (ch === ' ')) { if (space) jolt(choices.items.find((x) => x.word.pos > 0)!.el, 'pulse-once'); return; }
      const { done, missed } = choices.key(ch);
      if (missed) return choices.items.forEach((x) => x.el.classList.contains('now') && jolt(x.el, 'wobble'));
      if (!done) return;
      task.textContent = '';
      if (!step) said = [];
      said.push(done.text);
      used.add(done.text);
      perform(done.text);
      const text = said.join(' ');
      line.textContent = `${text} ...`;
      if (++step < ACTS[act]!.length) return offer();
      const sentence = `${text[0]!.toUpperCase()}${text.slice(1)}.`;
      line.textContent = sentence;
      play.push(sentence);
      applause();
      step = 0;
      plates.replaceChildren();
      if (++act < ACTS.length) {
        choices.items = [];
        api.expect('');
        rest = REST;
        return;
      }
      over = true;
      // The whole play once more, to read aloud.
      plates.append(...play.map((x, i) => s('text', { x: 500, y: 378 + i * 46, class: 'big', 'font-size': 34 }, x)));
      api.finish(true);
    },
    tick(dt) { if (rest > 0 && (rest -= dt) <= 0) offer(); },
  };
}
