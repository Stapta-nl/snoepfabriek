import { t } from '../content/nl';
import { CLUES } from '../content/world1';
import { sound } from '../core/audio';
import { h } from '../ui/dom';
import type { Game, GameApi } from './types';

/** A riddle: work out the password from the clues. Mistakes only give extra hints. */
export function door(api: GameApi): Game {
  const password = api.stage.password!;
  const slots = [...password].map(() => h('span', { class: 'slot' }));
  const row = h('div', { class: 'slots' }, ...slots);
  const hint = h('p', { class: 'hint', role: 'status' });
  const el = h('div', { class: 'field door' },
    h('div', { class: 'clue-grid' }, ...api.profile.clues.map((id) => CLUES[id]).filter((c) => !!c).map((c) =>
      h('div', { class: 'clue' }, h('span', { class: 'clue-icon' }, c.icon), h('div', {}, h('strong', {}, c.title), h('p', {}, c.text))))),
    row, hint);
  let typed = '', tries = 0, locked = false;
  const draw = () => slots.forEach((slot, i) => { slot.textContent = (typed[i] ?? '').toUpperCase(); });
  api.expect('');

  return {
    el,
    key(ch) {
      if (locked) return;
      if (ch === 'Backspace') typed = typed.slice(0, -1);
      else if (/^[a-z]$/.test(ch)) typed += ch;
      else return;
      draw();
      if (typed.length < password.length) return;
      locked = true;
      if (typed === password) {
        row.classList.add('open');
        sound.power();
        api.finish(true, tries === 0 ? ['door-first-try'] : [], { wrongTries: tries });
        return;
      }
      sound.miss();
      row.classList.add('shake');
      hint.textContent = t.doorHints[Math.min(tries++, t.doorHints.length - 1)]!;
      setTimeout(() => { typed = ''; draw(); row.classList.remove('shake'); locked = false; }, 600);
    },
    tick() {},
  };
}
