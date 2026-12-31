import { EXAMPLE, exampleRecords } from '../content/example';
import { t } from '../content/nl';
import type { Profile } from '../core/profile';
import { band, MIN_DAY, MIN_LETTER, overview, percent, type GameCount, type Overview, type Score } from '../core/overview';
import { store } from '../core/store';
import { anonymous, MAX_RECORDS, playersIn, telemetry } from '../core/telemetry';
import { ROWS } from '../core/typing';
import { show } from '../ui/app';
import { h, s } from '../ui/dom';
import { ICONS } from './arcade';
import { download, mapScreen } from './map';

const text = t.overview;
const number = new Intl.NumberFormat('nl-NL');
const dates = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat('nl-NL', { ...options, timeZone: 'UTC' });
  return (day: number) => format.format(day * 86_400_000);
};
const longDay = dates({ weekday: 'long', day: 'numeric', month: 'long' });
const date = dates({ day: 'numeric', month: 'long' });
const shortDay = dates({ day: 'numeric', month: 'numeric' });
/** A short round is still a minute, never nothing. */
const minutes = (seconds: number) => (seconds > 0 ? Math.max(1, Math.round(seconds / 60)) : 0);
const listOf = (letters: string[]) => new Intl.ListFormat('nl-NL').format(letters.map((l) => l.toUpperCase()));
const FACES = ['🥱', '🙂', '🤩'];
const GAMES_SHOWN = 6;

/** The same figures as a table, for screen readers and for who wants to know exactly. */
function table(heads: string[], rows: string[][]): HTMLElement {
  return h('details', {}, h('summary', {}, text.table), h('table', {},
    h('thead', {}, h('tr', {}, ...heads.map((x) => h('th', { scope: 'col' }, x)))),
    h('tbody', {}, ...rows.map(([first, ...rest]) => h('tr', {}, h('th', { scope: 'row' }, first), ...rest.map((x) => h('td', {}, x)))))));
}

function card(title: string, example: boolean, take: string, wide: boolean, ...body: (Node | string | false | undefined)[]): HTMLElement {
  return h('section', { class: `facts${wide ? ' wide' : ''}` },
    h('header', {}, h('h2', {}, title), example && h('span', { class: 'example-tag' }, text.example)), h('p', { class: 'take' }, take), ...body);
}

/** A tooltip for the mouse; the table has the same figures. */
const tip = (label: string) => h('span', { class: 'tooltip' }, label);
/** The first, last and every third day get a date, so that they never touch. */
const dayLabel = (days: number, i: number) => (days <= 7 || (days - 1 - i) % 3 === 0);

function timeCard({ time }: Overview, example: boolean): HTMLElement {
  const played = time.filter((d) => d.seconds > 0), longest = Math.max(...time.map((d) => d.seconds / 60));
  const step = [2, 5, 10, 20, 30, 60].find((x) => longest <= x * 2) ?? Math.ceil(longest / 120) * 60, top = step * 2;
  const mean = minutes(played.reduce((n, d) => n + d.seconds, 0) / (played.length || 1));
  const take = text.timeTake(played.length, mean);
  return card(text.time, example, take, false,
    h('div', { class: 'plot', role: 'img', 'aria-label': `${text.time}. ${take}` },
      ...[0, step, top].map((v) => h('span', { class: 'gridline', style: `bottom:${(v / top) * 100}%` }, text.minute(number.format(v)))),
      h('div', { class: 'columns' }, ...time.map((d, i) => h('div', { class: 'column' },
        d.seconds > 0 && h('i', { style: `height:${Math.max(2, (d.seconds / 60 / top) * 100)}%` }),
        dayLabel(time.length, i) && h('small', {}, shortDay(d.day)), tip(`${longDay(d.day)}: ${text.minute(number.format(minutes(d.seconds)))}`))))),
    table([text.day, text.timeUnit], time.map((d) => [longDay(d.day), number.format(minutes(d.seconds))])));
}

function accuracyCard({ accuracy, trend }: Overview, example: boolean): HTMLElement {
  const help = h('p', { class: 'help' }, text.rightHelp(MIN_DAY));
  if (accuracy.length < 2) return card(text.right, example, accuracy[0] ? text.rightOne(percent(accuracy[0])) : text.rightFew, false, help);
  const take = trend ? `${text.trend[trend.change](trend.from, trend.to)}${trend.newLetters.length && trend.change !== 'up' ? ` ${text.newLetters(listOf(trend.newLetters))}` : ''}` : text.rightEarly;
  // The axis starts below the lowest day; a line may do that, unlike bars.
  const low = Math.min(60, Math.floor((Math.min(...accuracy.map(percent)) - 1) / 20) * 20), base = Math.max(0, low);
  const y = (n: number) => ((n - base) / (100 - base)) * 100;
  const x = (i: number) => ((i + 0.5) / accuracy.length) * 100;
  const last = accuracy.length - 1;
  return card(text.right, example, take, false,
    h('div', { class: 'plot', role: 'img', 'aria-label': `${text.right} ${take}` },
      ...[base, base + (100 - base) / 2, 100].map((v) => h('span', { class: 'gridline', style: `bottom:${y(v)}%` }, text.percent(v))),
      h('span', { class: 'gridline goal-line', style: `bottom:${y(85)}%` }),
      s('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none' }, s('polyline', { points: accuracy.map((d, i) => `${x(i)},${100 - y(percent(d))}`).join(' ') })),
      h('div', { class: 'columns' }, ...accuracy.map((d, i) => h('div', { class: 'column' },
        h('u', { class: percent(d) >= 92 && 'high', style: `bottom:${y(percent(d))}%` }, i === last && h('b', {}, text.percent(percent(d)))),
        dayLabel(accuracy.length, i) && h('small', {}, shortDay(d.day)), tip(`${longDay(d.day)}: ${text.percent(percent(d))}`))))),
    help, h('p', { class: 'help' }, text.twoStars), table([text.day, text.rightUnit, text.presses], accuracy.map((d) => [longDay(d.day), text.percent(percent(d)), number.format(d.presses)])));
}

function lettersCard({ letters, mixups }: Overview, example: boolean): HTMLElement {
  const share = (x: Score) => x.right / x.presses;
  const typed = Object.entries(letters), judged = typed.filter(([, x]) => band(x) !== undefined).sort(([, a], [, b]) => share(b) - share(a));
  const strong = judged.filter(([, x]) => band(x) === 2).slice(0, 5).map(([ch]) => ch);
  const weak = judged.filter(([, x]) => band(x) === 0).reverse().slice(0, 3).map(([ch]) => ch);
  const take = !judged.length ? text.lettersFew
    : [strong.length && text.strong(listOf(strong)), weak.length && text.weak(listOf(weak))].filter(Boolean).join(' ') || text.middle;
  const key = (ch: string) => {
    const x = letters[ch], level = band(x), label = ch.toUpperCase();
    return h('span', { class: `heat ${level === undefined ? (x ? 'few' : 'unseen') : `band${level}`}` }, h('b', {}, label), h('small', {}, x && level !== undefined ? text.percent(percent(x)) : x ? '…' : ''),
      tip(x ? text.keyTip(label, x.right, x.presses) : `${label}: ${text.unseen.toLowerCase()}`));
  };
  return card(text.letters, example, take, true,
    h('div', { class: 'letters' },
      h('div', {},
        h('div', { class: 'heatmap', role: 'img', 'aria-label': `${text.letters} ${take}` }, ...ROWS.map((row) => h('div', {}, ...[...row].filter((ch) => /[a-z]/.test(ch) || letters[ch]).map(key)))),
        h('ul', { class: 'heat-legend' }, ...[...text.bands, text.few, text.unseen].map((label, i) => h('li', {}, h('i', { class: `heat ${['band0', 'band1', 'band2', 'few', 'unseen'][i]}` }), label))),
        h('p', { class: 'help' }, text.lettersHelp(MIN_LETTER))),
      judged.length > 0 && h('div', { class: 'mixups' }, h('h3', {}, text.mixups), mixups.length
        ? h('ul', {}, ...mixups.map((m) => h('li', {}, h('strong', {}, text.mixup(m.expected.toUpperCase(), m.typed.toUpperCase())), `: ${text.times(m.times)}`, m.why && h('small', {}, text.mixupWhy[m.why]))))
        : h('p', { class: 'help' }, text.noMixups))),
    typed.length > 0 && table([text.letter, text.rightUnit, text.presses], typed.sort(([a], [b]) => a.localeCompare(b)).map(([ch, x]) => [ch.toUpperCase(), band(x) === undefined ? text.few : text.percent(percent(x)), number.format(x.presses)])));
}

const gameName = (g: GameCount['game']) => (g === 'other' ? text.otherGame : t.games[g] || text.door);

function gamesCard({ games }: Overview, example: boolean): HTMLElement {
  const most = games[0], fun = [...games].sort((a, b) => b.fun[2] - a.fun[2]);
  // Only name a favourite when there is one.
  const take = [most && most.played > 1 && most.played > (games[1]?.played ?? 0) && text.gamesTake(gameName(most.game), most.played),
    fun[0] && fun[0].fun[2] > 1 && fun[0].fun[2] > (fun[1]?.fun[2] ?? 0) && text.funTake(gameName(fun[0].game), fun[0].fun[2])].filter(Boolean).join(' ');
  return card(text.games, example, take || text.gamesHelp, true,
    h('ul', { class: 'game-bars' }, ...games.slice(0, GAMES_SHOWN).map((g) => h('li', {},
      h('span', {}, h('span', { 'aria-hidden': 'true' }, g.game === 'other' ? '🎮' : ICONS[g.game]), ` ${gameName(g.game)}`),
      h('span', { class: 'track' }, h('i', { style: `--part:${g.played / most!.played}`, 'aria-hidden': 'true' }), h('b', {}, `${g.played}×`)),
      h('span', { class: 'faces' }, ...(g.fun.some(Boolean) ? FACES.flatMap((face, i) => (g.fun[i] ? [h('span', { title: t.funOptions[i] }, h('span', { role: 'img', 'aria-label': t.funOptions[i] }, face), ` ${g.fun[i]}×`)] : [])) : [h('small', {}, text.noRating)]))))),
    games.length > GAMES_SHOWN && h('p', { class: 'help' }, text.moreGames(games.length - GAMES_SHOWN)),
    !!take && h('p', { class: 'help' }, text.gamesHelp),
    table([text.game, text.played, text.stopped, ...t.funOptions], games.map((g) => [gameName(g.game), ...[g.played, g.stopped, ...g.fun].map(String)])));
}

/** What a parent sees before downloading the play data: one player at a time, never side by side. */
export function parentsScreen(p: Profile): void {
  const back = () => mapScreen(p);
  // Nothing is recorded on this screen, so what is shown here is exactly what is downloaded.
  const records = telemetry.all(), file = telemetry.export();
  const ids = playersIn(records);
  const names = new Map(store.profiles.map((x) => [x.id, x.name]));
  const nameOf = (id: string) => names.get(id) ?? `${text.unknown} (${anonymous(ids.indexOf(id))})`;
  const players = [...new Set([p.id, ...ids])];
  const view = h('div', { class: 'overview' });

  function draw(id: string): void {
    const real = overview(records, id), example = !real, o = real ?? overview(exampleRecords(new Date()), EXAMPLE)!;
    const total = minutes(o.seconds);
    view.replaceChildren(...[
      example ? h('p', { class: 'example-note' }, h('span', { class: 'example-tag' }, text.example), ' ', text.noData(nameOf(id))) : h('p', {}, text.period(date(o.first), date(o.last)), ' ', text.called(nameOf(id), anonymous(ids.indexOf(id)))),
      o.tapped > 0 && h('p', {}, text.tapped(o.tapped)),
      h('ul', { class: 'totals' }, ...([[o.days, text.days(o.days)], [total, text.minutes(total)], [o.rounds, text.rounds(o.rounds)]] as const).map(([n, label]) => h('li', {}, h('b', {}, number.format(n)), ` ${label}`))),
      timeCard(o, example), accuracyCard(o, example), lettersCard(o, example), gamesCard(o, example)].filter((x) => x !== false));
  }
  draw(p.id);

  const raw = h('pre', { tabindex: 0, 'aria-label': text.raw });
  show(h('main', { class: 'screen page parents' },
    h('header', { class: 'bar' }, h('h1', {}, t.parents),
      players.length > 1 ? h('fieldset', { class: 'choice' }, h('legend', { class: 'visually-hidden' }, text.pick), ...players.map((id) =>
        h('label', {}, h('input', { type: 'radio', name: 'player', checked: id === p.id, onchange: () => draw(id) }), h('span', {}, nameOf(id)))))
        : h('span', { class: 'stat' }, p.name),
      h('button', { class: 'btn', autofocus: true, onclick: back }, t.back)),
    view,
    h('section', { class: 'file' }, h('h2', {}, text.file),
      ids.length > 0 && h('ul', {}, ...ids.map((id, i) => h('li', {}, text.called(names.get(id) ?? text.unknown, anonymous(i))))),
      h('p', {}, text.fileHelp), h('p', {}, text.fileMax(number.format(MAX_RECORDS))),
      // The whole file can be long, so it is only drawn when asked for.
      ids.length > 0 && h('details', { ontoggle: () => { raw.textContent ||= file; } }, h('summary', {}, text.raw), raw)),
    h('footer', { class: 'download' }, h('p', { class: 'small' }, ids.length ? t.telemetryHelp : text.empty),
      h('button', { class: 'btn primary', disabled: !ids.length, onclick: () => download(file, `speeldata-${new Date().toISOString().slice(0, 10)}.json`) }, t.telemetry))),
  { onKey: (e) => { if (e.key === 'Escape') back(); } });
}
