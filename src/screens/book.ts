import { t } from '../content/nl';
import { CLUES } from '../content/worlds';
import type { Profile } from '../core/profile';
import { show } from '../ui/app';
import { portrait } from '../ui/character';
import { bottleMarkup } from '../ui/bottle';
import { clueIcon } from '../ui/clue';
import { h, markup, s } from '../ui/dom';
import { recipeCard } from '../ui/recipe';
import { mapScreen } from './map';

export function bookScreen(p: Profile): void {
  const back = () => mapScreen(p);
  show(h('main', { class: 'screen page' },
    h('header', { class: 'bar' }, h('h1', {}, t.book), h('button', { class: 'btn primary', autofocus: true, onclick: back }, t.back)),
    h('h2', {}, t.clues),
    h('div', { class: 'clue-grid' }, ...Object.entries(CLUES).map(([id, c]) => p.clues.includes(id)
      ? h('div', { class: 'clue' }, clueIcon(c), h('div', {}, h('strong', {}, c.title), h('p', {}, c.text)))
      : h('div', { class: 'clue missing' }, h('span', { class: 'clue-icon' }, '?'), h('p', {}, t.noClue)))),
    // From the moment the player made one: before that, it would give away the end.
    p.recipes.length > 0 && h('h2', {}, t.tastes),
    p.recipes.length > 0 && h('div', { class: 'tastes' }, ...[...p.recipes].reverse().map(recipeCard)),
    h('h2', {}, t.brews),
    p.brews.length ? h('div', { class: 'bottles' }, ...[...p.brews].reverse().map((b) => h('figure', {}, s('svg', { viewBox: '-60 -95 120 180', 'aria-hidden': 'true' }, markup(bottleMarkup(b.parts))), h('figcaption', {}, b.name)))) : h('p', { class: 'small' }, t.noBrews),
    h('h2', {}, t.suspects),
    h('div', { class: 'clue-grid' }, ...t.bios.filter((b) => b.who !== 'florus' || p.recipes.length).map((b) =>
      h('div', { class: 'clue' }, portrait(b.who), h('div', {}, h('strong', {}, t.speakers[b.who]), h('p', {}, b.text)))))),
  { onKey: (e) => { if (e.key === 'Escape') back(); } });
}
