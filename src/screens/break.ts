import { COLORS } from '../content/character';
import { GYM, TRICKY, type Exercise } from '../content/gym';
import { MOVES, type Move } from '../content/moves';
import { t } from '../content/nl';
import { unlockAchievements } from '../core/achievements';
import { sound } from '../core/audio';
import type { Profile } from '../core/profile';
import { ENOUGH_BREAKS, session } from '../core/session';
import { store } from '../core/store';
import { dayKey } from '../core/streak';
import { pick } from '../games/fx';
import { show } from '../ui/app';
import { backdropMarkup } from '../ui/backdrops';
import { actorMarkup, behindMarkup, heroMarkup, moverMarkup } from '../ui/character';
import { h, markup, s } from '../ui/dom';
import { bigHands } from '../ui/hands';
import { touch } from '../ui/touch';
import { homeScreen } from './home';

let previous: string[] = [];

/** One move of each kind, never the same as last time. */
function pickMoves(): Move[] {
  const moves = MOVES.map((kind) => pick(kind.filter((m) => !previous.includes(m.id))));
  previous = moves.map((m) => m.id);
  return moves;
}

const PINK = '#ffd9e6';

const TURNS = ['fingers', 'wrists', 'fingers', 'eyes'] as const;
/** This many exercises do not come back yet. */
const REMEMBERED = 4;
let turn = 0;
let recent: string[] = [];

/** Something that was not done before, if there is any. */
function pickExercise(p: Profile): Exercise {
  const options = GYM[TURNS[turn++ % TURNS.length]!].filter((x) => !recent.includes(x.id) && (x.id !== TRICKY || p.gym.length >= 3));
  const fresh = options.filter((x) => !p.gym.includes(x.id));
  const chosen = pick(fresh.length ? fresh : options);
  recent = [...recent, chosen.id].slice(-REMEMBERED);
  return chosen;
}

/** Continues with `next`, after a break when it is time for one. `mini`: the player goes on playing, so a small one fits too. */
export function withBreak(p: Profile, next: () => void, mini = false): void {
  const due = p.breaksOn ? session.due(mini) : undefined;
  if (due === 'big') breakScreen(p, next); else if (due) gymScreen(p, next); else next();
}

/** Two hands around the eyes; shown with the exercise "binoculars". */
const goggles = (color: string, frog = false) => markup([-1, 1].map((side) => `<g transform="scale(${side} 1)${frog ? ' translate(6 -34)' : ''}" fill="none" stroke-linecap="round"><path d="M40 12Q66 8 46-4" stroke="#2a1430" stroke-width="20"/><path d="M40 12Q66 8 46-4" stroke="${color}" stroke-width="12"/><circle cx="18" cy="-2" r="17" stroke="#2a1430" stroke-width="15"/><circle cx="18" cy="-2" r="17" stroke="${color}" stroke-width="8"/></g>`).join(''), { class: 'goggles' });

/** Milliseconds to read how it ended, before a key goes on. */
const READ_FIRST = 1500;

/** Two arms crossed in front; shown with the move "hug". */
const hugging = (color: string) => markup([-1, 1].map((side) => `<g transform="scale(${side} 1)" fill="none" stroke-linecap="round"><path d="M38 12Q36 42-14 37" stroke="#2a1430" stroke-width="20"/><path d="M38 12Q36 42-14 37" stroke="${color}" stroke-width="12"/></g>`).join(''), { class: 'hugging' });

/** The parts that both breaks share. `figures`: where the hero and Spekkie stand, and how big. */
function breakParts(p: Profile, title: string, cls: string, figures: [hero: [number, number], spekkie: [number, number]], ...over: SVGElement[]) {
  const color = COLORS[p.character.color]!;
  const figure = (who: 'hero' | 'spekkie', [x, scale]: [number, number]) => s('g', { transform: `translate(${x} 450) scale(${scale})` },
    s('g', { class: 'mover' }, s('g', { transform: `translate(0 ${who === 'hero' ? -58 : -44})` },
      markup(who === 'hero' ? behindMarkup(p.character) + moverMarkup(heroMarkup(p.character, ''), color, p.character.shape === 'octopus') : moverMarkup(actorMarkup(who, p.character), PINK)),
      who === 'hero' ? goggles(color, p.character.shape === 'kikker') : goggles(PINK), hugging(who === 'hero' ? color : PINK))));
  const stage = s('svg', { viewBox: '0 0 1000 560', 'aria-hidden': 'true' }, markup(backdropMarkup('hal')), figure('spekkie', figures[1]), figure('hero', figures[0]), ...over);
  const text = h('p', { class: 'break-text', 'aria-live': 'polite' });
  const note = h('p', { class: 'break-note' });
  const corner = h('div', { class: 'break-clock' });
  const prize = h('div', { class: 'break-prize' });
  const buttons = h('div', { class: 'row' });
  const screen = h('main', { class: `screen break ${cls}` }, h('h1', {}, title), h('div', { class: 'break-stage' }, stage, corner), text, note, prize, buttons);
  return {
    screen, text, note, corner,
    button: (label: string, run: () => void, primary = false) => h('button', { class: primary ? 'btn primary large' : 'btn', onclick: run }, label),
    /** `focus`: when the last button gets it, so that a stray key does not press it too soon. */
    setButtons(list: HTMLElement[], focus: 'now' | 'later' | 'never' = 'now'): void {
      buttons.replaceChildren(...list);
      const last = list.at(-1);
      if (focus === 'now') last?.focus();
      if (focus === 'later') setTimeout(() => { if (!buttons.contains(document.activeElement)) last?.focus(); }, READ_FIRST);
    },
    /** Saves, and shows a prize that was just won. */
    save(): void {
      const fresh = unlockAchievements(p);
      store.save(p);
      screen.classList.toggle('won', fresh.length > 0);
      prize.replaceChildren(...fresh.map((a) => h('div', { class: 'trophy got' }, h('span', { class: 'clue-icon' }, a.icon), h('div', {}, h('small', {}, t.newTrophy), h('strong', {}, a.title), h('p', {}, a.text)))));
    },
  };
}

/** Time to read before an exercise starts counting. */
const READING = 2;

/** One small exercise, mostly for the fingers. It starts at once, and no key can skip it by accident. */
export function gymScreen(p: Profile, next: () => void): void {
  session.startMini();
  const exercise = pickExercise(p), { poses, step = 1 } = exercise;
  const hands = poses && bigHands(COLORS[p.character.color]!);
  const parts = breakParts(p, t.gymTitle, 'gym', hands ? [[90, 0.95], [915, 0.95]] : [[400, 2], [700, 1.4]], ...(hands ? [hands.el] : []));
  const { screen, text, note, corner, button, setButtons } = parts;
  const time = exercise.seconds + READING;
  /** How long it still takes, without a number that hurries. */
  const bar = h('i', { class: 'gym-time' });
  let seconds = 0, shown = 0;

  const pose = () => {
    if (!hands || !poses) return;
    hands.show(poses[shown % poses.length]!);
    // Up and down a scale, a soft note for each pose. Quick poses have no note of their own.
    if (shown && (step >= 1 || shown % 2 === 0)) { const n = shown % 8; sound.note(n > 4 ? 8 - n : n, 1); }
    shown++;
  };
  const timer = window.setInterval(() => {
    seconds += 0.125;
    bar.style.transform = `scaleX(${Math.max(0, 1 - seconds / time)})`;
    if (shown * step <= seconds) pose();
    if (seconds >= time) end();
  }, 125);
  const stop = () => { clearInterval(timer); hands?.stop(); };

  function end(): void {
    clearInterval(timer);
    session.endMini(false);
    if (!p.gym.includes(exercise.id)) p.gym.push(exercise.id);
    parts.save();
    sound.power();
    hands?.show({ spread: 0.5 });
    screen.removeAttribute('data-move');
    corner.replaceChildren();
    text.textContent = exercise.joke ? `${t.speakers.spekkie}: “${exercise.joke}”` : t.gymDone;
    note.textContent = touch.on ? '' : t.gymBack;
    setButtons([button(t.next, next, true)], 'later');
  }

  screen.setAttribute('data-move', exercise.id);
  text.textContent = exercise.text;
  note.textContent = t.gymCare;
  corner.append(bar);
  pose();
  show(screen, { onLeave: stop });
  setButtons([button(t.breakSkip, () => { session.endMini(true); next(); })], 'never');
}

/** Three moves, away from the chair. */
export function breakScreen(p: Profile, next: () => void): void {
  const today = session.startBreak(p, dayKey(new Date()));
  store.save(p);
  const moves = pickMoves();
  const parts = breakParts(p, t.breakTitle, 'big', [[400, 2], [700, 1.4]]);
  const { screen, text, note, corner, button, setButtons } = parts;
  let timer = 0;

  function move(i: number): void {
    const m = moves[i];
    if (!m) return end();
    screen.setAttribute('data-move', m.id);
    text.textContent = m.text;
    note.textContent = m.caution ?? '';
    sound.power();
    let left = m.seconds;
    corner.textContent = String(left);
    timer = window.setInterval(() => {
      corner.textContent = String(--left);
      if (left <= 0) { clearInterval(timer); move(i + 1); }
    }, 1000);
  }

  function end(): void {
    p.breaks++;
    parts.save();
    sound.win();
    screen.removeAttribute('data-move');
    corner.textContent = '';
    const line = t.posture[p.breaks % t.posture.length]!;
    text.textContent = t.breakDone;
    note.textContent = line.who === 'hero' ? line.text : `${t.speakers[line.who]}: “${line.text}”`;
    if (today >= ENOUGH_BREAKS) {
      text.textContent = t.enough;
      setButtons([button(t.enoughMore, next), button(t.enoughStop, homeScreen, true)], 'later');
    } else setButtons([button(t.next, next, true)], 'later');
  }

  text.textContent = t.breakIntro;
  show(screen, { onLeave: () => clearInterval(timer) });
  setButtons([button(t.breakSkip, next), button(t.breakGo, () => { setButtons([button(t.skip, next)], 'never'); move(0); }, true)]);
}
