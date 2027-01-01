import { t } from '../content/nl';
import { IDEAS, RECIPE, recipeLine, WISHES } from '../content/tower';
import type { Actor } from '../content/story';
import { sound } from '../core/audio';
import { nextNumber, RECIPE_MAX } from '../core/profile';
import { TypedWord } from '../core/typing';
import { behind } from '../ui/backdrops';
import { letterColor } from '../ui/bottle';
import { actorMarkup } from '../ui/character';
import { markup, s, set, wordLabel } from '../ui/dom';
import { near, nudged } from './choices';
import { cover, fitText, jolt, moveTo, pick, say, shuffled, zoom } from './fx';
import { H, W, type Game, type GameApi } from './types';

/** Seconds without a key before ideas come up, or before the full stop lights up. */
const QUIET = 4;
/** Seconds to see a line go onto the card: rest for the hands. */
const REST = 1.4;
const ALLOWED = /^[\p{L}\d ,!?'-]$/u;
const LINE = 46;

interface Idea { word: string; el: SVGGElement; update(pos: number): void }

/**
 * Write a recipe for a taste that does not exist yet: a beginning to type, and then anything at all until the full stop.
 * What a player makes up has no mistakes, and it goes nowhere but into the profile: not to the play data, letter by letter or whole.
 */
export function recept(api: GameApi): Game {
  const wish = api.stage.wish ? pick(WISHES) : undefined, taster: Actor = wish?.who ?? 'florus';
  const number = nextNumber(api.profile);
  const backdrop = behind('torenkamer', 400);
  const title = s('text', { x: 500, y: 36, class: 'big', 'font-size': 26 });
  const paper = s('rect', { x: 90, y: 60, width: 560, height: 236, rx: 20, class: 'recipe-paper' });
  const lines = RECIPE.map((_, i) => s('text', { x: 122, y: 142 + i * LINE, class: 'recipe-line', 'font-size': 27 }));
  const heading = s('text', { x: 122, y: 97, class: 'recipe-head', 'font-size': 25 }, `${t.taste(number)}`);
  const card = s('g', {}, paper, heading, ...lines);
  const body = s('g', {}, markup(actorMarkup(taster, api.profile.character)));
  // Florus gets his colour back at the end of the story, and keeps it.
  const grey = !wish && !api.profile.stages[api.stage.id];
  const person = s('g', { class: grey ? 'taster colourless' : 'taster' }, body);
  const personBox = s('g', { class: 'hopper slow' }, person);
  const ideas = s('g'), desk = s('g'), party = s('g');
  const el = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'field tower recept' }, backdrop, s('path', { d: 'M-900 400H1900V1300H-900Z', class: 'tower-floor' }), personBox, card, title, ideas, desk, party);

  /** Starts the line again, which also works on a phone, where there is no Backspace. */
  const wipe = s('g', { class: 'wipe' }, s('rect', { x: -62, y: -19, width: 124, height: 38, rx: 19 }), s('text', { y: 7, 'font-size': 20 }, t.wipe));
  wipe.addEventListener('click', () => { if (over || rest > 0) return; mine = ''; quiet = 0; follow(); write(); expect(); });

  const own: string[] = [];
  let word = new TypedWord(RECIPE[0]!), mine = '', offered: Idea[] = [], quiet = 0, rest = 0, over = false, small = false, room = W;
  const size = wish && (wish.who === 'blijkolos' || wish.who === 'draak' || wish.who === 'bui') ? 0.9 : 1.7;

  const line = () => own.length;
  const tell = (text: string) => say(title, text, small ? room - 30 : 960);

  /** The line that is being written, at the bottom. */
  function write(): void {
    const all = word.text + mine, font = Math.min(44, (room - 70) / ((Math.max(all.length, 20) + 2) * 0.54));
    const plate = s('rect', { x: 500 - room / 2 + 14, y: 404, width: room - 28, height: 78, rx: 24, class: word.done ? 'plate gold' : 'plate' });
    if (!word.done) {
      const label = wordLabel(word.text, 500, 458, font);
      label.update(word.pos);
      desk.replaceChildren(s('g', { class: 'now' }, plate, label.el));
    } else {
      // Typed by the player, so it goes in as text and never as markup.
      desk.replaceChildren(s('g', { class: 'now' }, plate, s('text', { x: 500, y: 458, class: 'word', 'font-size': font }, s('tspan', { class: 'typed' }, word.text), s('tspan', {}, mine), s('tspan', { class: 'caret' }, '▏'))), mine ? wipe : '');
      fitText(desk.querySelector('text')!, room - 64);
      moveTo(wipe, 500 + room / 2 - 76, 402);
    }
  }

  function expect(): void {
    if (!word.done) return api.expect(word.next);
    const idea = mine && offered.find((x) => x.word.startsWith(mine.toLowerCase()));
    if (idea) return api.expect(idea.word[mine.length] ?? '.');
    if (!mine && offered.length) return api.offer(offered.map((x) => x.word[0]).join(''));
    api.expect(mine && quiet >= QUIET ? '.' : '');
  }

  function place(): void {
    offered.forEach((x, i) => set(x.el, { transform: `translate(${small ? 500 + (i - 1) * 196 : 180 + i * 200} 352)` }));
  }

  /** Three pictures with a word, for whoever has no idea yet. Typing one is as good as making one up. */
  function suggest(): void {
    if (offered.length || mine) return;
    const list = IDEAS[line()]!, chosen: string[] = [];
    for (const x of shuffled(Object.keys(list))) if (chosen.length < 3 && !chosen.some((o) => near(o[0]!, x[0]!))) chosen.push(x);
    offered = chosen.map((x) => {
      const label = wordLabel(x, 14, 9, x.length > 8 ? 22 : 27);
      return { word: x, update: label.update, el: s('g', { class: 'idea' }, s('g', { class: 'pop-in' }, s('rect', { x: -94, y: -30, width: 188, height: 60, rx: 22, class: 'plate' }), s('text', { x: -70, y: 10, 'font-size': 29, 'text-anchor': 'middle' }, list[x]!), label.el)) };
    });
    ideas.replaceChildren(...offered.map((x) => x.el));
    place();
  }

  function follow(): void {
    offered.forEach((x) => x.update(mine && x.word.startsWith(mine.toLowerCase()) ? mine.length : 0));
  }

  function begin(): void {
    word = new TypedWord(RECIPE[line()]!);
    mine = '';
    quiet = 0;
    offered = [];
    ideas.replaceChildren();
    tell(wish && !line() ? `${t.speakers[wish.who as 'mol']}: “${wish.text}”` : t.recipeTasks[line()]!);
    write();
    expect();
  }

  /** The line goes onto the card, and the card takes the colour of everything in it. */
  function finishLine(): void {
    const text = mine.trim();
    lines[line()]!.textContent = recipeLine(line(), text);
    own.push(text);
    fitText(lines[line() - 1]!, 500);
    paper.style.stroke = letterColor(own.join(''));
    jolt(lines[line() - 1]!, 'pop-in');
    sound.splash();
    desk.replaceChildren();
    ideas.replaceChildren();
    offered = [];
    api.expect('');
    if (line() < RECIPE.length) { rest = REST; return; }
    taste();
  }

  function taste(): void {
    over = true;
    const name = own[0]!;
    api.keepRecipe({ number, lines: [...own] });
    card.classList.add('off');
    tell(wish ? pick(t.tasteFriend) : t.tasteStart);
    arrange();
    const label = (text: string, y: number, px: number) => s('text', { x: 500, y, class: 'big', 'font-size': Math.min(px, (room - 50) / (text.length * 0.56)) }, text);
    jolt(body, 'burp');
    setTimeout(() => {
      person.classList.remove('colourless');
      el.classList.add('tasted');
      sound.win();
      party.replaceChildren(...['#ff4f79', '#ffd23f', '#35d6b5', '#4aa8ff'].map((c, i) => s('circle', { cx: 500, cy: 270, r: 30, stroke: c, class: 'ring', style: `animation-delay:${i * 0.25}s` })),
        label(`${t.taste(number)}: ${name}`, 440, 44));
      fitText(party.querySelector('text')!, room - 50);
      if (!wish) { tell(t.tasteYes(name)); fitText(title, room - 50); }
    }, 1800);
    api.finish(true, [], { length: own.join('').length });
  }

  function arrange(): void {
    set(card, { transform: small ? 'translate(130 0)' : '' });
    personBox.classList.toggle('off', small && !over);
    moveTo(personBox, over ? 500 : 812, over ? 290 : 300, ` scale(${over ? size * 1.35 : size})`);
    place();
  }

  arrange();
  begin();
  return {
    el,
    erases: true,
    enters: true,
    fit(aspect) {
      const see = zoom(el, aspect, 205, 0, 590, 496, 0.6);
      small = !!aspect;
      room = small ? see.right - see.left : W;
      set(title, { x: 500, y: small ? 4 : 36 });
      cover(backdrop, 400, small ? see : undefined);
      arrange();
      if (over) return;
      tell(title.getAttribute('data-text')!);
      if (rest <= 0) write();
    },
    get linger() { return over ? 6 : 1; },
    key(ch) {
      if (over || rest > 0) return;
      quiet = 0;
      if (!word.done) {
        if (ch === 'Backspace' || ch === 'Enter') return;
        const wanted = word.next;
        if (nudged(api, word, ch)) return jolt(desk.firstElementChild!, 'pulse-once');
        if (ch !== wanted.toLowerCase()) { api.miss(wanted, ch); return jolt(desk.firstElementChild!, 'wobble'); }
        if (!api.shift(wanted)) return jolt(desk.firstElementChild!, 'pulse-once');
        word.type(ch);
        api.hit(ch);
        if (word.done) tell(t.recipeOwn[line()]!);
      } else if (ch === 'Backspace') mine = mine.slice(0, -1);
      else if (ch === '.' || ch === 'Enter') {
        // An empty line is no mistake either: here are some ideas.
        if (mine.trim()) return finishLine();
        suggest();
      } else {
        if (!ALLOWED.test(ch) || mine.length >= RECIPE_MAX || (ch === ' ' && (!mine || mine.endsWith(' ')))) return;
        mine += api.upper ? ch.toUpperCase().slice(0, 1) : ch;
        sound.hit(4);
      }
      follow();
      write();
      expect();
    },
    tick(dt) {
      if (over) return;
      if (rest > 0) { if ((rest -= dt) <= 0) begin(); return; }
      if (!word.done) return;
      const before = quiet;
      quiet += dt;
      if (before < QUIET && quiet >= QUIET) { suggest(); expect(); }
    },
  };
}
