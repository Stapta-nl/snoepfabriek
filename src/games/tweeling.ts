import { CHARACTER_OPTIONS, COLORS, DEFAULT_CHARACTER, type Character } from '../content/character';
import { t } from '../content/nl';
import { JARS } from '../content/labyrinth';
import { sound } from '../core/audio';
import { TypedWord } from '../core/typing';
import { behind } from '../ui/backdrops';
import { heroMarkup } from '../ui/character';
import { markup, s, set, wordLabel } from '../ui/dom';
import { touch } from '../ui/touch';
import { freshWord, nudged } from './choices';
import { cover, floatText, jolt, moveTo, say, sayAgain, shuffled, zoom } from './fx';
import { H, W, type Game, type GameApi } from './types';

const HEROES = 6;
/** After this many turns, the twin of the first card wiggles if it has been seen before. */
const PATIENCE = 12, JAR_PATIENCE = 4;
/** Seconds to watch a jar get its colour back: rest for the hands. */
const REST = 2;

interface Card { face: string; word: string; box: SVGGElement; el: SVGGElement; back: SVGGElement; update(pos: number): void; seen: boolean }

/** Five heroes that differ in shape and colour, and the player's own. */
function faces(own: Character): string[] {
  const shapes = shuffled(CHARACTER_OPTIONS.shape.filter((x) => x !== own.shape));
  const colors = shuffled(Object.keys(COLORS).filter((x) => x !== own.color));
  return [heroMarkup(own), ...shapes.slice(0, HEROES - 1).map((shape, i) => heroMarkup({ ...DEFAULT_CHARACTER, shape, color: colors[i]! }))];
}

/** A jar without a taste; the class `empty-jar` around it makes it grey. */
const jar = ({ icon, color }: typeof JARS[number]) => `<path class="filling" d="M-38-28Q-46-20-46-6V36Q-46 50-32 50H32Q46 50 46 36V-6Q46-20 38-28Z" fill="${color}" stroke="#2a1430" stroke-width="5"/><rect x="-38" y="-48" width="76" height="20" rx="6" fill="#8a5f86" stroke="#2a1430" stroke-width="4"/><text class="taste" y="30" font-size="50" text-anchor="middle">${icon}</text>`;

/** Find the twins: typing the word on a card turns it over. In the story they are jars, and each pair gets a label. There is no clock, and it cannot be lost. */
export function tweeling(api: GameApi): Game {
  const jars = !!api.stage.labels, kinds = jars ? JARS.map(jar) : faces(api.profile.character), PAIRS = kinds.length;
  const backdrop = behind(api.stage.scene, 455);
  const title = s('text', { x: 500, y: 42, class: 'big', 'font-size': 30 });
  const table = s('g'), paper = s('g');
  const el = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'field twins' }, backdrop, title, table, paper);
  let small = false, width = Infinity;

  const cards = shuffled(kinds.flatMap((face) => [face, face])).map((face): Card => {
    const back = s('g', { class: 'card-back' });
    const el = s('g', { class: jars ? 'card empty-jar' : 'card' }, s('rect', { x: -104, y: -62, width: 208, height: 124, rx: 22, class: 'card-paper' }), back,
      s('g', { class: 'card-face' }, markup(face, { transform: 'translate(0 10) scale(.78)' })));
    const box = s('g', {}, el);
    table.append(box);
    return { face, word: '', box, el, back, update: () => {}, seen: false };
  });
  const first = jars ? t.jarFirst : t.twinFirst;
  /** Cards with a picture that has not been paired yet. */
  let left = cards;
  /** Cards that are open now, at most two. */
  let open: Card[] = [];
  /** What has been typed; several words can still fit. */
  let typed = '';
  let turns = 0, found = 0, over = false, rest = 0;
  /** The label that is being written, for the pair that was just found. */
  let label: { word: TypedWord; update(pos: number): void; pair: Card[] } | undefined;

  function deal(card: Card): void {
    // Without a word that fits, the old one stays.
    card.word = freshWord(api, left.map((x) => x.word)) ?? card.word;
    const label = wordLabel(card.word, 0, 13, 40);
    card.update = label.update;
    card.back.replaceChildren(s('rect', { x: -94, y: -52, width: 188, height: 104, rx: 16, class: 'card-edge' }), s('rect', { x: -84, y: -30, width: 168, height: 60, rx: 20, class: 'plate' }), label.el);
  }

  const looking = () => open.length === 2;
  const closed = () => left.filter((x) => !open.includes(x));
  const fitting = () => closed().filter((x) => x.word.startsWith(typed));

  function arrange(): void {
    cards.forEach((card, i) => (small ? moveTo(card.box, 280 + (i % 3) * 220, (jars ? 190 : 128) + Math.floor(i / 3) * 134) : jars ? moveTo(card.box, 276 + (i % 3) * 224, 132 + Math.floor(i / 3) * 134) : moveTo(card.box, 164 + (i % 4) * 224, 126 + Math.floor(i / 4) * 134)));
  }

  /** One line to write on, below the cards. */
  function write(pair: Card[]): void {
    const word = new TypedWord(JARS[kinds.indexOf(pair[0]!.face)]!.label), y = 428;
    const text = wordLabel(word.text, 500, y + 16, 48);
    paper.replaceChildren(s('g', { class: 'now' }, s('rect', { x: 270, y: y - 38, width: 460, height: 76, rx: 14, class: 'plate gold' }), text.el));
    label = { word, update: text.update, pair };
    say(title, t.labelWrite, width);
    api.expect(word.next);
  }

  function draw(): void {
    const now = fitting();
    el.classList.toggle('started', typed !== '');
    left.forEach((x) => {
      const on = now.includes(x);
      x.update(on ? typed.length : 0);
      x.el.classList.toggle('now', on);
    });
    // Which card to turn is up to the player, so a key lights up only when one word is left.
    api.expect(looking() ? ' ' : now.length === 1 ? now[0]!.word[typed.length]! : '');
  }

  /** The two that did not match turn back, each with a new word: what counts is where the picture was. */
  function close(): void {
    for (const card of open) {
      deal(card);
      card.el.classList.remove('open');
      jolt(card.el, 'flip');
    }
    open = [];
    say(title, first, width);
    draw();
  }

  function turn(card: Card): void {
    typed = '';
    table.querySelectorAll('.hint').forEach((x) => x.classList.remove('hint'));
    card.el.classList.add('open');
    jolt(card.el, 'flip');
    open.push(card);
    const first = open[0]!;
    if (open.length === 1) {
      sound.pop();
      say(title, t.twinSecond, width);
      const twin = left.find((x) => x !== card && x.face === card.face)!;
      if (turns >= (jars ? JAR_PATIENCE : PATIENCE) && twin.seen) twin.el.classList.add('hint');
    } else {
      turns++;
      if (first.face === card.face) match(first, card);
      else { sound.pop(); say(title, touch.goal(t.twinLook), width); }
    }
    card.seen = true;
    if (!label) draw();
  }

  function match(...pair: Card[]): void {
    left = left.filter((x) => !pair.includes(x));
    open = [];
    found++;
    pair.forEach((x) => { x.el.classList.remove('now'); x.el.classList.add('found'); });
    sound.power();
    floatText(el, t.twinFound, 500, 240);
    if (jars) return write(pair);
    next();
  }

  function next(): void {
    say(title, found === PAIRS ? t.twinDone : first, width);
    if (found < PAIRS) return;
    over = true;
    api.finish(true, [], { turns });
  }

  cards.forEach(deal);
  arrange();
  say(title, first);
  draw();
  return {
    el,
    erases: true,
    fit(aspect) {
      const see = zoom(el, aspect, 164, -4, 672, 604);
      small = !!aspect;
      width = small ? see.right - see.left - 30 : Infinity;
      cover(backdrop, small ? 520 : 455, small ? see : undefined);
      set(title, { y: small ? 30 : 42, 'font-size': small ? 34 : 30 });
      sayAgain(title, width);
      set(paper, { transform: small ? 'translate(0 82)' : '' });
      arrange();
    },
    get linger() { return over ? 1.8 : 1; },
    key(ch) {
      if (over || rest > 0) return;
      if (label) {
        if (ch === 'Backspace') return;
        const { word, pair } = label, wanted = word.next;
        if (nudged(api, word, ch)) return jolt(paper.firstElementChild!, 'pulse-once');
        if (!word.type(ch)) { api.miss(wanted, ch); return jolt(paper.firstElementChild!, 'wobble'); }
        api.hit(ch);
        label.update(word.pos);
        if (!word.done) return api.expect(word.next);
        pair.forEach((x) => x.el.classList.remove('empty-jar'));
        label = undefined;
        say(title, t.labelDone, width);
        sound.win();
        api.expect('');
        rest = REST;
        return;
      }
      // Looking takes as long as the player likes. A letter that starts a word is fine too.
      if (looking()) {
        if (ch !== ' ' && !closed().some((x) => x.word.startsWith(ch))) return;
        close();
      }
      if (ch === ' ') return;
      if (ch === 'Backspace') { typed = ''; return draw(); }
      const wanted = fitting();
      if (!wanted.some((x) => x.word[typed.length] === ch)) {
        // Before a word is started nobody knows which card was meant, so it is no mistake.
        if (typed || wanted.length === 1) api.miss(wanted[0]!.word[typed.length]!, ch);
        return;
      }
      api.hit(ch);
      typed += ch;
      const done = wanted.find((x) => x.word === typed);
      if (done) turn(done); else draw();
    },
    tick(dt) {
      if (rest <= 0 || (rest -= dt) > 0) return;
      paper.replaceChildren();
      next();
      if (!over) draw();
    },
  };
}
