import { t } from '../content/nl';
import { STAGES, worldOf, WORLDS } from '../content/worlds';
import { levelOf } from '../core/level';
import { newParts } from '../core/parts';
import { exportProfile, type Profile, type Tempo } from '../core/profile';
import { store } from '../core/store';
import { dayKey, streakOf } from '../core/streak';
import { telemetry } from '../core/telemetry';
import { show } from '../ui/app';
import { backdropMarkup } from '../ui/backdrops';
import { heroSvg } from '../ui/character';
import { h, markup, modal, s } from '../ui/dom';
import { touch } from '../ui/touch';
import { fullscreenButton } from '../ui/window';
import { arcadeScreen, clockChoice, ICONS, openGames } from './arcade';
import { bookScreen } from './book';
import { createScreen } from './create';
import { homeScreen, totalStars } from './home';
import { parentsScreen } from './parents';
import { playScreen } from './play';
import { dayScreen, villageCalls, villageOpen } from './village';
import { trophyScreen } from './trophies';

const fileName = (p: Profile) => `snoepfabriek-${p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'speler'}.json`;

export function download(text: string, name: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  h('a', { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function choice<T extends string>(label: string, options: Record<T, string>, value: T, pick: (v: T) => void): HTMLElement {
  return h('fieldset', { class: 'choice' }, h('legend', {}, label), ...(Object.entries(options) as [T, string][]).map(([v, text]) =>
    h('label', {}, h('input', { type: 'radio', name: label, checked: v === value, onchange: () => pick(v) }), h('span', {}, text))));
}

function settings(p: Profile): void {
  const onOff = { on: t.on, off: t.off };
  const dialog = modal(t.settings, [
    choice<Tempo>(t.tempo, t.tempos, p.tempo, (v) => { p.tempo = v; store.save(p); }),
    h('p', { class: 'small' }, t.tempoHelp),
    choice(t.keyboard, onOff, p.showKeyboard ? 'on' : 'off', (v) => { p.showKeyboard = v === 'on'; store.save(p); }),
    choice(t.breaksOn, onOff, p.breaksOn ? 'on' : 'off', (v) => { p.breaksOn = v === 'on'; store.save(p); }),
    choice(t.sound, onOff, store.sound ? 'on' : 'off', (v) => { store.sound = v === 'on'; }),
    h('button', { class: 'btn', onclick: () => download(exportProfile(p), fileName(p)) }, t.download),
    h('p', { class: 'small' }, t.downloadHelp),
    h('h3', {}, t.parents),
    h('button', { class: 'btn', onclick: () => { dialog.close(); parentsScreen(p); } }, t.overview.open),
    h('p', { class: 'small' }, t.overview.openHelp),
    h('p', { class: 'small' }, t.healthHelp),
    h('button', { class: 'btn quiet', onclick: () => {
      dialog.close();
      modal(t.remove, [h('p', {}, t.removeAsk(p.name))], [{ label: t.cancel, primary: true }, { label: t.remove, run: () => { store.remove(p.id); telemetry.remove(p.id); homeScreen(); } }]);
    } }, t.remove),
  ], [{ label: t.save, primary: true }]);
}

/** The last two weeks, today last. */
function streakInfo(p: Profile): void {
  const now = new Date();
  const streak = streakOf(p.days, dayKey(now));
  modal(t.streak, [
    h('p', { class: 'streak-count' }, `🔥 ${t.days(streak.current)}`),
    h('div', { class: 'days' }, ...Array.from({ length: 14 }, (_, i) => {
      const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 13 + i);
      return h('span', { class: p.days.includes(dayKey(day)) ? 'on' : '' }, t.week[day.getDay()]!);
    })),
    h('p', {}, `${t.record(streak.best)} · ${t.spare(streak.spare)}`), h('p', { class: 'small' }, t.streakHelp),
  ], [{ label: t.ok, primary: true }]);
}

/** Shows a world; without `world`, the one where the player is now. */
export function mapScreen(p: Profile, world?: number): void {
  const current = STAGES.find((st) => !p.stages[st.id]) ?? STAGES.at(-1)!;
  const furthest = worldOf(current);
  const shown = world ?? furthest;
  const rooms = WORLDS[shown]!.stages;
  // In a world that is finished, the hero waits at the last room.
  const here = shown === furthest ? rooms.indexOf(current) : rooms.length - 1;
  const title = h('h2');
  const goal = h('p');
  const describe = (i: number) => { title.textContent = rooms[i]!.title; goal.textContent = touch.goal(rooms[i]!.goal); };
  describe(here);
  const path = rooms.map(({ at }, i) => {
    if (!i) return `M${at[0]} ${at[1]}`;
    const from = rooms[i - 1]!.at, mid = (from[0] + at[0]) / 2;
    return `C${mid} ${from[1]} ${mid} ${at[1]} ${at[0]} ${at[1]}`;
  }).join('');
  const shards = WORLDS.filter((w) => p.stages[w.stages.at(-1)?.id ?? '']?.stars).length;
  const streak = streakOf(p.days, dayKey(new Date()));
  const { level, into, size } = levelOf(p.sweets);

  show(h('main', { class: 'screen map' },
    h('header', { class: 'bar' },
      h('button', { class: 'who', onclick: () => createScreen(p) }, heroSvg(p.character), h('span', {}, h('strong', {}, p.name), h('span', { class: 'who-edit' }, t.hero)), newParts(p).length > 0 && h('span', { class: 'new-mark' }, t.newMark)),
      h('span', { class: 'level' }, h('b', {}, t.level(level)), h('progress', { max: size, value: into, 'aria-label': t.level(level) })),
      h('button', { class: `stat streak${streak.playedToday ? ' lit' : ''}`, title: t.streak, onclick: () => streakInfo(p) }, `🔥 ${streak.current}`),
      h('span', { class: 'stat', title: t.stars }, `★ ${totalStars(p)}`),
      h('span', { class: 'stat', title: t.recipe }, `📜 ${shards}/6`),
      h('nav', { class: 'row end' },
        villageOpen(p) && h('button', { class: villageCalls(p) ? 'btn calls' : 'btn', onclick: () => dayScreen(p) }, `📦 ${t.daily.title}`),
        openGames(p).length > 0 && h('button', { class: 'btn primary', onclick: () => arcadeScreen(p) }, t.arcade),
        h('button', { class: 'btn', onclick: () => bookScreen(p) }, t.book),
        h('button', { class: 'btn', onclick: () => trophyScreen(p) }, t.trophies),
        h('button', { class: 'btn', onclick: () => settings(p) }, t.settings),
        h('button', { class: 'btn quiet', onclick: homeScreen }, t.switchPlayer), fullscreenButton())),
    h('div', { class: 'land' }, shown === 0 ? factory(p.stages[rooms.at(-1)!.id] ? rooms.length : here, rooms.length) : s('svg', { viewBox: '0 0 1000 560', preserveAspectRatio: 'xMidYMid slice', class: 'skyline', 'aria-hidden': 'true' }, markup(backdropMarkup(WORLDS[shown]!.map!))),
      s('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', class: 'route' }, s('path', { d: path }), s('path', { d: path, class: 'dash' })),
      ...rooms.map((st, i) => {
        const open = i <= here, stars = p.stages[st.id]?.stars ?? 0;
        return h('button', {
          class: `node ${st.game}${i === here ? ' here' : ''}${stars ? ' done' : ''}`, style: `--x:${st.at[0]}%;--y:${st.at[1]}%`,
          disabled: !open, autofocus: i === here, 'aria-label': `${st.title}, ${stars} ${t.stars}`,
          onclick: () => playScreen(p, st), onfocus: () => describe(i), onmouseenter: () => describe(i),
        }, i === here && heroSvg(p.character), h('span', { class: 'disc' }, open ? ICONS[st.game] : '🔒'),
          h('span', { class: 'node-stars' }, '★'.repeat(stars), h('i', {}, '★'.repeat(3 - stars))));
      })),
    h('footer', { class: 'info' }, h('div', { class: 'goal' }, title, goal), clockChoice(p),
      h('nav', { class: 'worlds', 'aria-label': t.world }, ...WORLDS.map((w, i) =>
        h('button', { class: i === shown ? 'open' : '', disabled: i > furthest, 'aria-current': i === shown, onclick: () => mapScreen(p, i) }, `${i > furthest ? '🔒' : '★'} ${w.name}`)),
        WORLDS[furthest + 1]?.stages.length === 0 && h('span', { class: 'small' }, t.soon)))));
}

/** Factory skyline; a window lights up for every room that has been restored. */
function factory(lit: number, rooms: number): SVGSVGElement {
  const windows = Array.from({ length: 24 }, (_, i) => s('rect', {
    x: 40 + i * 40 + (i % 3) * 4, y: 190 + (i * 53) % 90, width: 20, height: 28, rx: 8, class: i % rooms < lit ? 'lit' : 'dark',
  }));
  return s('svg', { viewBox: '0 0 1000 420', preserveAspectRatio: 'xMidYMax slice', class: 'skyline', 'aria-hidden': 'true' },
    s('circle', { cx: 655, cy: 66, r: 38, class: 'moon' }),
    s('path', { class: 'far', d: 'M0 420V240H70V90Q95 70 120 90V240H200V170L270 120V170L340 120V170L410 120V230H470V60Q500 36 530 60V230H600Q600 130 690 130T780 230H840V150H880V230H1000V420Z' }),
    s('path', { class: 'near', d: 'M0 420V330H90Q90 280 150 280T210 330H380V300H520V330H640Q640 270 720 270T800 330H1000V420Z' }), ...windows);
}

