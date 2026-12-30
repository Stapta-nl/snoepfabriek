import { t } from '../content/nl';
import { ARCADE_GAMES, arcadeSource, arcadeStage, WORLD1, type GameKind } from '../content/world1';
import type { Profile } from '../core/profile';
import { show } from '../ui/app';
import { backdropMarkup } from '../ui/backdrops';
import { h, markup, s } from '../ui/dom';
import { mapScreen } from './map';
import { playScreen } from './play';

export const ICONS: Record<GameKind, string> = { splash: '🎨', hap: '🍬', kart: '🏎️', door: '🔒', boss: '👾' };

export const openGames = (p: Profile) => ARCADE_GAMES.filter((g) => p.stages[arcadeSource(g).id]);

/** Free play: any mini game found so far, always with fresh words. */
export function arcadeScreen(p: Profile): void {
  const open = openGames(p);
  const reached = WORLD1.filter((st) => p.stages[st.id]);
  const start = (g: GameKind) => playScreen(p, arcadeStage(g, t.games[g], reached));
  const back = () => mapScreen(p);
  show(h('main', { class: 'screen page' },
    h('header', { class: 'bar' }, h('h1', {}, t.arcade), h('button', { class: 'btn', onclick: back }, t.back)),
    h('p', {}, t.arcadeHelp),
    h('div', { class: 'cabinets' }, ...ARCADE_GAMES.map((g, i) => {
      const record = p.stages[`arcade-${g}`];
      return h('button', { class: `cabinet ${g}`, disabled: !open.includes(g), autofocus: i === 0, onclick: () => start(g) },
        s('svg', { viewBox: '250 60 500 400', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': 'true' }, markup(backdropMarkup(arcadeSource(g).scene))),
        h('span', { class: 'cabinet-icon', 'aria-hidden': 'true' }, open.includes(g) ? ICONS[g] : '🔒'),
        h('strong', {}, t.games[g]), h('small', {}, open.includes(g) ? '★'.repeat(record?.stars ?? 0) || ' ' : t.arcadeLocked));
    })),
    open.length > 1 && h('button', { class: 'btn primary large center', onclick: () => start(open[Math.floor(Math.random() * open.length)]!) }, t.surprise)),
  { onKey: (e) => { if (e.key === 'Escape') back(); } });
}
