import { t } from '../content/nl';
import { WORLD1, WORLDS } from '../content/world1';
import { levelOf } from '../core/level';
import { exportProfile, type Profile, type Tempo } from '../core/profile';
import { store } from '../core/store';
import { dayKey, streakOf } from '../core/streak';
import { telemetry } from '../core/telemetry';
import { show } from '../ui/app';
import { heroSvg } from '../ui/character';
import { h, modal, s } from '../ui/dom';
import { arcadeScreen, ICONS, openGames } from './arcade';
import { bookScreen } from './book';
import { createScreen } from './create';
import { homeScreen, totalStars } from './home';
import { playScreen } from './play';
import { trophyScreen } from './trophies';

const fileName = (p: Profile) => `snoepfabriek-${p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'speler'}.json`;

function download(text: string, name: string): void {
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
    h('button', { class: 'btn', onclick: () => download(telemetry.export(), `speeldata-${new Date().toISOString().slice(0, 10)}.json`) }, t.telemetry),
    h('p', { class: 'small' }, t.telemetryHelp),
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

export function mapScreen(p: Profile): void {
  const reached = WORLD1.findIndex((st) => !p.stages[st.id]);
  const here = reached < 0 ? WORLD1.length - 1 : reached;
  const title = h('h2');
  const goal = h('p');
  const describe = (i: number) => { title.textContent = WORLD1[i]!.title; goal.textContent = WORLD1[i]!.goal; };
  describe(here);
  const path = WORLD1.map(({ at }, i) => {
    if (!i) return `M${at[0]} ${at[1]}`;
    const from = WORLD1[i - 1]!.at, mid = (from[0] + at[0]) / 2;
    return `C${mid} ${from[1]} ${mid} ${at[1]} ${at[0]} ${at[1]}`;
  }).join('');
  const shards = p.stages['w1-baas']?.stars ? 1 : 0;
  const streak = streakOf(p.days, dayKey(new Date()));
  const { level, into, size } = levelOf(p.sweets);

  show(h('main', { class: 'screen map' },
    h('header', { class: 'bar' },
      h('button', { class: 'who', onclick: () => createScreen(p), title: t.edit }, heroSvg(p.character), h('strong', {}, p.name)),
      h('span', { class: 'level' }, h('b', {}, t.level(level)), h('progress', { max: size, value: into, 'aria-label': t.level(level) })),
      h('button', { class: `stat streak${streak.playedToday ? ' lit' : ''}`, title: t.streak, onclick: () => streakInfo(p) }, `🔥 ${streak.current}`),
      h('span', { class: 'stat', title: t.stars }, `★ ${totalStars(p)}`),
      h('span', { class: 'stat', title: t.recipe }, `📜 ${shards}/6`),
      h('nav', { class: 'row end' },
        openGames(p).length > 0 && h('button', { class: 'btn primary', onclick: () => arcadeScreen(p) }, t.arcade),
        h('button', { class: 'btn', onclick: () => bookScreen(p) }, t.book),
        h('button', { class: 'btn', onclick: () => trophyScreen(p) }, t.trophies),
        h('button', { class: 'btn', onclick: () => settings(p) }, t.settings),
        h('button', { class: 'btn quiet', onclick: homeScreen }, t.switchPlayer))),
    h('div', { class: 'land' }, factory(shards > 0 ? WORLD1.length : here),
      s('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', class: 'route' }, s('path', { d: path }), s('path', { d: path, class: 'dash' })),
      ...WORLD1.map((st, i) => {
        const open = i <= here, stars = p.stages[st.id]?.stars ?? 0;
        return h('button', {
          class: `node ${st.game}${i === here ? ' here' : ''}${stars ? ' done' : ''}`, style: `left:${st.at[0]}%;top:${st.at[1]}%`,
          disabled: !open, autofocus: i === here, 'aria-label': `${st.title}, ${stars} ${t.stars}`,
          onclick: () => playScreen(p, st), onfocus: () => describe(i), onmouseenter: () => describe(i),
        }, i === here && heroSvg(p.character), h('span', { class: 'disc' }, open ? ICONS[st.game] : '🔒'),
          h('span', { class: 'node-stars' }, '★'.repeat(stars), h('i', {}, '★'.repeat(3 - stars))));
      })),
    h('footer', { class: 'info' }, h('div', { class: 'goal' }, title, goal),
      h('div', { class: 'worlds' }, h('span', { class: 'small' }, t.soon), h('ol', {}, ...WORLDS.map((w, i) =>
        h('li', { class: i ? '' : 'open' }, `${i ? '🔒' : '★'} ${w.name}`)))))));
}

/** Factory skyline; a window lights up for every room that has been restored. */
function factory(lit: number): SVGSVGElement {
  const windows = Array.from({ length: 24 }, (_, i) => s('rect', {
    x: 40 + i * 40 + (i % 3) * 4, y: 190 + (i * 53) % 90, width: 20, height: 28, rx: 8, class: i % WORLD1.length < lit ? 'lit' : 'dark',
  }));
  return s('svg', { viewBox: '0 0 1000 420', preserveAspectRatio: 'xMidYMax slice', class: 'skyline', 'aria-hidden': 'true' },
    s('circle', { cx: 655, cy: 66, r: 38, class: 'moon' }),
    s('path', { class: 'far', d: 'M0 420V240H70V90Q95 70 120 90V240H200V170L270 120V170L340 120V170L410 120V230H470V60Q500 36 530 60V230H600Q600 130 690 130T780 230H840V150H880V230H1000V420Z' }),
    s('path', { class: 'near', d: 'M0 420V330H90Q90 280 150 280T210 330H380V300H520V330H640Q640 270 720 270T800 330H1000V420Z' }), ...windows);
}

