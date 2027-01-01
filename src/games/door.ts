import { t } from '../content/nl';
import type { Clue } from '../content/stage';
import { CLUES } from '../content/worlds';
import { sound } from '../core/audio';
import { markGuess, type Mark } from '../core/riddle';
import { clueIcon } from '../ui/clue';
import { h } from '../ui/dom';
import type { Game, GameApi } from './types';

/** Coloured marks also have a symbol, for children who see colours differently. */
const SYMBOL: Record<Mark, string> = { right: '✓', moved: '↔', wrong: '✕' };
const RANK: Record<Mark, number> = { wrong: 0, moved: 1, right: 2 };
/** Quick enough for the detective hat. */
const FEW_TRIES = 3;
const ROWS_SHOWN = 4;
/** With more clues than this, they are small: only the icon and the title. */
const BIG_CLUES = 4;

/**
 * Crack the password with the clues, and with coloured feedback on every guess. Each wrong
 * guess also earns a nugget: first hints, then letters. So everybody gets in.
 */
export function door(api: GameApi): Game {
  const password = api.stage.password!;
  const nuggets = api.stage.nuggets ?? [];
  const slots = [...password].map(() => h('span', { class: 'slot' }));
  const row = h('div', { class: 'slots' }, ...slots);
  const history = h('div', { class: 'guesses' });
  const hint = h('p', { class: 'hint', role: 'status' });
  const caps = new Map([...api.letters].filter((c) => /[a-z]/.test(c)).sort().map((c) => [c, h('span', { class: 'lettercap' }, c.toUpperCase())]));
  const best = new Map<string, Mark>();
  const small = (api.stage.clues?.length ?? 0) > BIG_CLUES;
  const card = (clue: Clue) =>
    h('div', { class: 'clue' }, clueIcon(clue), h('div', {}, h('strong', {}, clue.title), !small && h('p', {}, clue.text)));
  const el = h('div', { class: 'field door' },
    api.stage.riddle ? card({ icon: '❓', title: t.doorRiddle, text: api.stage.riddle }) : h('div', { class: small ? 'clue-grid few-words' : 'clue-grid' }, ...api.profile.clues.filter((id) => api.stage.clues?.includes(id)).map((id) => CLUES[id]!).map(card)),
    h('div', { class: 'lock-panel' },
      h('div', { class: 'lock-main' }, history, row, hint),
      h('div', { class: 'lock-side' }, h('strong', {}, t.doorLetters), h('div', { class: 'lettercaps' }, ...caps.values()),
        h('ul', { class: 'legend' }, ...(['right', 'moved', 'wrong'] as const).map((m) => h('li', {}, h('span', { class: `mark ${m}` }, SYMBOL[m]), t.doorMarks[m]))))));
  let typed = '', tries = 0, given = 0, locked = false;

  function draw(): void {
    slots.forEach((slot, i) => {
      slot.textContent = (typed[i] ?? (i < given ? password[i]! : '')).toUpperCase();
      slot.classList.toggle('ghost', typed[i] === undefined && i < given);
    });
  }

  function wrong(): void {
    tries++;
    const marks = markGuess(typed, password);
    history.append(h('div', { class: 'guess', 'aria-label': [...typed].map((c, i) => `${c}: ${t.doorMarks[marks[i]!]}`).join(', ') },
      ...marks.map((m, i) => h('span', { class: `mark ${m}` }, typed[i]!.toUpperCase(), h('i', {}, SYMBOL[m])))));
    if (history.children.length > ROWS_SHOWN) history.firstElementChild!.remove();
    marks.forEach((m, i) => {
      const c = typed[i]!, old = best.get(c);
      if (!old || RANK[m] > RANK[old]) best.set(c, m);
      caps.get(c)?.setAttribute('class', `lettercap ${best.get(c)}`);
    });
    // Hints first; when those run out, one more letter each time.
    if (tries > nuggets.length) given = Math.min(password.length, given + 1);
    hint.textContent = nuggets[tries - 1] ?? (given < password.length ? t.doorLetter : t.doorAll);
    sound.miss();
    row.classList.add('shake');
    setTimeout(() => { typed = ''; draw(); row.classList.remove('shake'); locked = false; }, 500);
  }

  api.expect('');
  hint.textContent = t.doorStart;
  return {
    el,
    erases: true,
    key(ch) {
      if (locked) return;
      if (ch === 'Backspace') typed = typed.slice(0, -1);
      else if (caps.has(ch)) typed += ch;
      else return;
      draw();
      if (typed.length < password.length) return;
      locked = true;
      if (typed !== password) return wrong();
      row.classList.add('open');
      sound.power();
      api.finish(true, tries < FEW_TRIES ? ['door-first-try'] : [], { wrongTries: tries });
    },
    tick() {},
  };
}
