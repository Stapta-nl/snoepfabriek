import { COLORS } from '../content/character';
import { MOVES, type Move } from '../content/moves';
import { t } from '../content/nl';
import { unlockAchievements } from '../core/achievements';
import { sound } from '../core/audio';
import type { Profile } from '../core/profile';
import { ENOUGH_BREAKS, session } from '../core/session';
import { store } from '../core/store';
import { dayKey } from '../core/streak';
import { show } from '../ui/app';
import { backdropMarkup } from '../ui/backdrops';
import { actorMarkup, behindMarkup, heroMarkup, moverMarkup } from '../ui/character';
import { h, markup, s } from '../ui/dom';
import { homeScreen } from './home';

let previous: string[] = [];

/** One move of each kind, never the same as last time. */
function pickMoves(): Move[] {
  const moves = MOVES.map((kind) => {
    const options = kind.filter((m) => !previous.includes(m.id));
    return options[Math.floor(Math.random() * options.length)]!;
  });
  previous = moves.map((m) => m.id);
  return moves;
}

/** Continues with `next`, after a movement break when it is time for one. */
export function withBreak(p: Profile, next: () => void): void {
  if (p.breaksOn && session.breakDue) breakScreen(p, next); else next();
}

export function breakScreen(p: Profile, next: () => void): void {
  const today = session.startBreak(p, dayKey(new Date()));
  store.save(p);
  const moves = pickMoves();
  const figure = (who: 'hero' | 'spekkie', x: number, scale: number) => s('g', { transform: `translate(${x} 450) scale(${scale})` },
    s('g', { class: 'mover' }, markup(who === 'hero' ? behindMarkup(p.character) + moverMarkup(heroMarkup(p.character, ''), COLORS[p.character.color]!, p.character.shape === 'octopus') : moverMarkup(actorMarkup(who, p.character), '#ffd9e6'), { transform: `translate(0 ${who === 'hero' ? -58 : -44})` })));
  const stage = s('svg', { viewBox: '0 0 1000 560', 'aria-hidden': 'true' }, markup(backdropMarkup('hal')), figure('spekkie', 700, 1.4), figure('hero', 400, 2));
  const text = h('p', { class: 'break-text', 'aria-live': 'polite' });
  const caution = h('p', { class: 'break-note' });
  const clock = h('div', { class: 'break-clock' });
  const buttons = h('div', { class: 'row' });
  const screen = h('main', { class: 'screen break' }, h('h1', {}, t.breakTitle), h('div', { class: 'break-stage' }, stage, clock), text, caution, buttons);
  let timer = 0;

  const button = (label: string, run: () => void, primary = false) => h('button', { class: primary ? 'btn primary large' : 'btn', onclick: run }, label);
  const setButtons = (...list: HTMLElement[]) => { buttons.replaceChildren(...list); list.at(-1)?.focus(); };

  function move(i: number): void {
    const m = moves[i];
    if (!m) return end();
    screen.setAttribute('data-move', m.id);
    text.textContent = m.text;
    caution.textContent = m.caution ?? '';
    sound.power();
    let left = m.seconds;
    clock.textContent = String(left);
    timer = window.setInterval(() => {
      clock.textContent = String(--left);
      if (left <= 0) { clearInterval(timer); move(i + 1); }
    }, 1000);
  }

  function end(): void {
    p.breaks++;
    unlockAchievements(p);
    store.save(p);
    sound.win();
    screen.removeAttribute('data-move');
    clock.textContent = '';
    const line = t.posture[p.breaks % t.posture.length]!;
    text.textContent = t.breakDone;
    caution.textContent = line.who === 'hero' ? line.text : `${t.speakers[line.who]}: “${line.text}”`;
    if (today >= ENOUGH_BREAKS) {
      text.textContent = t.enough;
      setButtons(button(t.enoughMore, next), button(t.enoughStop, homeScreen, true));
    } else setButtons(button(t.next, next, true));
  }

  text.textContent = t.breakIntro;
  show(screen, { onLeave: () => clearInterval(timer) });
  setButtons(button(t.breakSkip, next), button(t.breakGo, () => { setButtons(button(t.skip, next)); move(0); }, true));
}
