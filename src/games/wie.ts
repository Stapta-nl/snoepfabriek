import { ANIMALS, misfits, questionsFor, THIEVES, TRAITS, type Animal } from '../content/animals';
import { t } from '../content/nl';
import { sound } from '../core/audio';
import { animalMarkup } from '../ui/animals';
import { behind } from '../ui/backdrops';
import { markup, s, set, wordLabel } from '../ui/dom';
import { cover, jolt, moveTo, pick, say as write, sayAgain, shuffled, zoom, type View } from './fx';
import { H, W, type Game, type GameApi } from './types';

/** After this many wrong picks for one clue, an animal that does not fit starts to yawn. */
const PATIENCE = 2;

interface Suspect { animal: Animal; el: Element; update(pos: number): void; box: SVGGElement; pose: SVGGElement }

/** Who did it? Send away every animal that does not match the clue, until one is left. */
export function wie(api: GameApi): Game {
  const story = api.stage.id.startsWith('w2');
  const thief: Animal = story ? 'reiger' : pick(THIEVES);
  const questions = questionsFor(thief, story ? ['veren', 'lang'] : []);
  const clue = s('text', { x: 500, y: 60, class: 'big', 'font-size': 38 });
  const task = s('text', { x: 500, y: 96, class: 'later', 'font-size': 24 });
  const speech = s('g', { class: 'say' });
  const cast = s('g');
  const backdrop = behind('moeras', 455);
  let see: View = { left: 0, top: 0, right: W, bottom: H, middle: W / 2 }, small = false;
  const el = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'field swamp' }, backdrop, clue, task, cast, speech);

  /** Two rows of four, or three rows of three on a small screen. */
  function seat(box: SVGElement, i: number): void {
    if (small) moveTo(box, 302 + (i % 3) * 198 + (i > 5 ? 99 : 0), 178 + Math.floor(i / 3) * 176);
    else moveTo(box, 135 + (i % 4) * 243, 185 + Math.floor(i / 4) * 185);
  }

  const suspects = shuffled(ANIMALS).map((animal, i): Suspect => {
    const label = wordLabel(animal, 0, 88, 32);
    const pose = markup(animalMarkup(animal));
    const el = s('g', { class: 'suspect' }, pose, s('rect', { x: -86, y: 58, width: 172, height: 44, rx: 22, class: 'plate' }), label.el);
    const box = s('g', { class: 'hopper' }, el);
    seat(box, i);
    cast.append(box);
    return { el, update: label.update, animal, box, pose };
  });
  /** What has been typed; several names can still fit (slak, slang). */
  let typed = '';
  let left = suspects, q = 0, wrong = 0, mistakes = 0, over = false;

  /** What an animal says now. */
  let said: { who: Suspect; text: string } | undefined;

  /** Draws the bubble above the animal that speaks; again after the field or the seats have changed. */
  function bubble(): void {
    if (!said) return speech.replaceChildren();
    const { who, text } = said;
    const [x, y] = who.box.style.transform.match(/-?[\d.]+/g)!.map(Number);
    const half = 24 + text.length * 6.2, cx = Math.min(see.right - half - 10, Math.max(see.left + half + 10, x!));
    speech.replaceChildren(s('rect', { x: cx - half, y: y! - 98, width: half * 2, height: 42, rx: 16, fill: '#fff6dc' }), s('text', { x: cx, y: y! - 70, 'font-size': 22 }, text));
  }

  function say(who: Suspect, text: string): void {
    said = { who, text };
    bubble();
    jolt(speech, 'pop-in');
  }

  const fitting = () => left.filter((x) => x.animal.startsWith(typed));

  function draw(): void {
    const now = fitting();
    left.forEach((x) => {
      const on = now.includes(x) && (typed !== '' || q >= questions.length);
      x.update(on ? typed.length : 0);
      x.el.classList.toggle('now', on);
    });
    // Working out who to type is the game, so a key lights up only when one name is left.
    api.expect(now.length === 1 ? now[0]!.animal[typed.length] ?? '' : '');
  }

  function ask(): void {
    const question = questions[q];
    if (!question) {
      write(clue, t.whoLast);
      write(task, t.whoLastTask);
      return draw();
    }
    const trait = TRAITS[question.trait];
    write(clue, `${q + 1}. ${question.yes ? trait.yes : trait.no}`);
    write(task, t.whoTask, small ? see.right - see.left - 20 : undefined);
    left.forEach((x) => x.el.classList.remove('yawn'));
    draw();
  }

  ask();
  return {
    el,
    fit(aspect) {
      see = zoom(el, aspect, 203, -34, 594, 674);
      small = !!aspect;
      cover(backdrop, small ? 560 : 455, small ? see : undefined);
      set(clue, { y: small ? 8 : 60 });
      set(task, { y: small ? 44 : 96, 'font-size': small ? 28 : 24 });
      sayAgain(task, small ? see.right - see.left - 20 : undefined);
      suspects.forEach((x, i) => { if (left.includes(x)) seat(x.box, i); });
      // The first call comes one frame after the start, when a quick player can already have an answer.
      bubble();
    },
    get linger() { return over ? 2.2 : 1; },
    key(ch) {
      if (over || ch === ' ') return;
      const wanted = fitting().map((x) => x.animal[typed.length]!);
      if (!wanted.includes(ch)) {
        // Before a name is started, a wrong letter is a guess, not a typing mistake.
        if (typed || left.length === 1) api.miss(wanted[0]!, ch);
        return;
      }
      api.hit(ch);
      typed += ch;
      const done = left.find((x) => x.animal === typed);
      if (!done) return draw();
      typed = '';
      const question = questions[q];
      if (!question) {
        over = true;
        sound.power();
        jolt(done.pose, 'sing');
        say(done, t.whoCaught);
        return api.finish(true, mistakes === 0 ? ['sleuth'] : [], { mistakes });
      }
      const out = misfits(left.map((x) => x.animal), question);
      if (!out.includes(done.animal)) {
        mistakes++;
        sound.miss();
        jolt(done.pose, 'wobble');
        const trait = TRAITS[question.trait];
        say(done, question.yes ? trait.have : trait.lack);
        ask();
        if (++wrong >= PATIENCE) left.find((x) => out.includes(x.animal))?.el.classList.add('yawn');
        return;
      }
      sound.pop();
      said = undefined;
      bubble();
      done.box.classList.add('leaving');
      moveTo(done.box, 1250, 300);
      left = left.filter((x) => x !== done);
      if (out.length === 1) { q++; wrong = 0; }
      ask();
    },
    tick() {},
  };
}
