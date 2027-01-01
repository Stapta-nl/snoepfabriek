import { isShift } from '../core/typing';
import { t } from '../content/nl';
import { WORLDS } from '../content/worlds';
import { ACHIEVEMENTS } from '../core/achievements';
import type { Profile } from '../core/profile';
import { show } from '../ui/app';
import { h } from '../ui/dom';
import { mapScreen } from './map';

export function trophyScreen(p: Profile): void {
  const back = () => mapScreen(p);
  const nf = new Intl.NumberFormat('nl-NL');
  show(h('main', { class: 'screen page' },
    h('header', { class: 'bar' }, h('h1', {}, t.trophies), h('span', { class: 'stat' }, `${p.achievements.length}/${ACHIEVEMENTS.length}`),
      h('button', { class: 'btn primary', autofocus: true, onclick: back }, t.back)),
    h('h2', {}, t.keysTitle), h('p', {}, t.keysHelp),
    h('div', { class: 'mastery' }, ...[...WORLDS.filter((w, i) => w.stages.length && (!i || p.stages[WORLDS[i - 1]!.stages.at(-1)?.id ?? ''])).map((w) => w.keys).join('')].map((ch) => {
      // A Shift key has tries only.
      const k = isShift(ch) ? { hits: p.attempts[ch]?.length ?? 0, misses: 0 } : p.keys[ch] ?? { hits: 0, misses: 0 };
      // Recent tries say more than old ones.
      const recent = p.attempts[ch];
      const accuracy = recent ? (recent.split('1').length - 1) / recent.length : k.hits ? k.hits / (k.hits + k.misses) : 0;
      return h('div', { class: 'cap', style: `--fill:${p.mastered.includes(ch) ? 100 : Math.round(accuracy * Math.min(1, k.hits / 30) * 100)}%` },
        h('b', isShift(ch) ? { class: 'wide' } : {}, isShift(ch) ? t.keyNames[ch] : ch.toUpperCase()), h('small', {}, p.mastered.includes(ch) ? '★' : k.hits ? `${Math.round(accuracy * 100)}%` : '–'));
    })),
    h('div', { class: 'trophies' }, ...ACHIEVEMENTS.map((a) => {
      const got = p.achievements.includes(a.id), value = got ? a.goal : Math.min(a.goal, a.value(p));
      return h('article', { class: got ? 'trophy got' : 'trophy' }, h('span', { class: 'clue-icon' }, a.icon),
        h('div', {}, h('strong', {}, a.title), h('p', {}, a.text),
          a.goal > 1 && h('div', { class: 'progress' }, h('progress', { max: a.goal, value, 'aria-label': a.title }), h('small', {}, `${nf.format(value)}/${nf.format(a.goal)}`))));
    }))),
  { onKey: (e) => { if (e.key === 'Escape') back(); } });
}
