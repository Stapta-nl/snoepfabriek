import { t } from '../content/nl';
import type { GameKind } from '../content/stage';
import { ARCADE, arcadeSource, arcadeStage, STAGES } from '../content/worlds';
import { store } from '../core/store';
import type { Profile } from '../core/profile';
import { show } from '../ui/app';
import { backdropMarkup } from '../ui/backdrops';
import { h, markup, s } from '../ui/dom';
import { mapScreen } from './map';
import { playScreen } from './play';

export const ICONS: Record<GameKind, string> = { splash: '🎨', hap: '🍬', kart: '🏎️', door: '🗝️', boss: '👾', sprong: '🪷', koor: '🎶', bellen: '🫧', brouw: '🥤', lantaarn: '🏮', wie: '🔎', trein: '🚂', bonbon: '🍫', theater: '🎭', tweeling: '🎴', sterren: '⭐', pluis: '🐑', bord: '🎲', stapel: '🏰', doolhof: '🌀', sluip: '🐾', recept: '📝', rit: '📦' };
/** Games where opponents move by the clock. */
const CLOCKED: GameKind[] = ['splash', 'hap', 'kart', 'boss', 'bellen'];

/** With or without a clock: two equal ways to play, the same stars. */
export function clockChoice(p: Profile): HTMLElement {
  const help = h('small');
  const draw = () => { help.textContent = t.clockHelp[p.timed ? 'on' : 'off']; };
  draw();
  return h('fieldset', { class: 'choice clock' }, h('legend', { class: 'visually-hidden' }, t.clock),
    ...(['on', 'off'] as const).map((v) => h('label', {}, h('input', { type: 'radio', name: 'clock', checked: (v === 'on') === p.timed, onchange: () => { p.timed = v === 'on'; store.save(p); draw(); } }), h('span', {}, t.clocks[v]))), help);
}

export const openGames = (p: Profile) => ARCADE.filter((a) => p.stages[a.room]).map((a) => a.game);

/** Free play: any mini game found so far, always with fresh words. */
export function arcadeScreen(p: Profile): void {
  const open = openGames(p);
  const reached = STAGES.filter((st) => p.stages[st.id]);
  const start = (g: GameKind) => playScreen(p, arcadeStage(g, t.games[g], reached));
  const back = () => mapScreen(p);
  show(h('main', { class: 'screen page' },
    h('header', { class: 'bar' }, h('h1', {}, t.arcade), h('button', { class: 'btn', onclick: back }, t.back)),
    h('p', {}, t.arcadeHelp), clockChoice(p),
    h('div', { class: 'cabinets' }, ...ARCADE.map(({ game: g }, i) => {
      const record = p.stages[`arcade-${g}`];
      return h('button', { class: `cabinet ${g}`, disabled: !open.includes(g), autofocus: i === 0, onclick: () => start(g) },
        s('svg', { viewBox: '250 60 500 400', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': 'true' }, markup(backdropMarkup(arcadeSource(g).scene))),
        h('span', { class: 'cabinet-icon', 'aria-hidden': 'true' }, open.includes(g) ? ICONS[g] : '🔒'),
        CLOCKED.includes(g) && h('span', { class: 'cabinet-clock', 'aria-hidden': 'true' }, '⏱️'), h('strong', {}, t.games[g]), h('small', {}, open.includes(g) ? '★'.repeat(record?.stars ?? 0) || ' ' : t.arcadeLocked));
    })),
    open.length > 1 && h('button', { class: 'btn primary large center', onclick: () => start(open[Math.floor(Math.random() * open.length)]!) }, t.surprise)),
  { onKey: (e) => { if (e.key === 'Escape') back(); } });
}
