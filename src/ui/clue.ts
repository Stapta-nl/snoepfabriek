import type { Clue } from '../content/stage';
import { h } from './dom';

/** The icon of a clue; a page of the diary shows its golden first letter. */
export const clueIcon = (clue: Clue): HTMLElement => h('span', { class: /^[A-Z]$/.test(clue.icon) ? 'clue-icon golden' : 'clue-icon' }, clue.icon);
