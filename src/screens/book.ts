import { t } from '../content/nl';
import { CLUES } from '../content/world1';
import type { Profile } from '../core/profile';
import { show } from '../ui/app';
import { portrait } from '../ui/character';
import { h } from '../ui/dom';
import { mapScreen } from './map';

export function bookScreen(p: Profile): void {
  const back = () => mapScreen(p);
  show(h('main', { class: 'screen page' },
    h('header', { class: 'bar' }, h('h1', {}, t.book), h('button', { class: 'btn primary', autofocus: true, onclick: back }, t.back)),
    h('h2', {}, t.clues),
    h('div', { class: 'clue-grid' }, ...Object.entries(CLUES).map(([id, c]) => p.clues.includes(id)
      ? h('div', { class: 'clue' }, h('span', { class: 'clue-icon' }, c.icon), h('div', {}, h('strong', {}, c.title), h('p', {}, c.text)))
      : h('div', { class: 'clue missing' }, h('span', { class: 'clue-icon' }, '?'), h('p', {}, t.noClue)))),
    h('h2', {}, t.suspects),
    h('div', { class: 'clue-grid' }, ...t.bios.map((b) =>
      h('div', { class: 'clue' }, portrait(b.who), h('div', {}, h('strong', {}, t.speakers[b.who]), h('p', {}, b.text)))))),
  { onKey: (e) => { if (e.key === 'Escape') back(); } });
}
