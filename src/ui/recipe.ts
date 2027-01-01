import { t } from '../content/nl';
import { recipeLine } from '../content/tower';
import type { Recipe } from '../core/profile';
import { letterColor } from './bottle';
import { h } from './dom';

/** A recipe of the player's own, as a card. The player's words go in as text only. */
export function recipeCard(r: Recipe): HTMLElement {
  return h('article', { class: 'recipe-card', style: `border-color:${letterColor(r.lines.join(''))}` },
    h('h2', {}, `${t.taste(r.number)}: ${r.lines[0]!}`), ...r.lines.map((x, i) => h('p', {}, recipeLine(i, x))));
}
