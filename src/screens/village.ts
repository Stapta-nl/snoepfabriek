import { t } from '../content/nl';
import { RACE, RIDE, ROUND, type GameKind, type Stage } from '../content/stage';
import { customerOf, CUSTOMERS, EXTRAS, type BuildId, type Customer } from '../content/village';
import { arcadeStage, STAGES } from '../content/worlds';
import { sound } from '../core/audio';
import {
  build, calmLine, canRace, choose, finishOrder, ghostSpeed, growth, ideasFor, kartParts, ME, newDaily, noteOf, noteRide, openDay, ORDERS, ordersDone, packWords, PACKING, practiceLines,
  questionOf, raceLine, returning, ridesToPart, suggestCalm, type Daily, type Me, type Week,
} from '../core/daily';
import { bag } from '../core/lines';
import type { Profile } from '../core/profile';
import { ENOUGH_BREAKS, session } from '../core/session';
import { store } from '../core/store';
import { dayKey } from '../core/streak';
import { show } from '../ui/app';
import { heroMarkup, heroSvg } from '../ui/character';
import { h, markup, s } from '../ui/dom';
import { touch } from '../ui/touch';
import { buildMarkup, KART_PARTS, kartMarkup, parcelMarkup, plotSvg } from '../ui/village';
import { arcadeScreen, clockChoice, ICONS, openGames } from './arcade';
import { withBreak } from './break';
import { homeScreen } from './home';
import { mapScreen } from './map';
import { findsOf, gainsOf, knownBy, playOrder, type Summary } from './play';

/** After world 2 there are enough letters for a day of parcels. */
const OPENS = 'w2-baas';
/** Seconds with the hands off the keys between two orders. */
const REST = 10;
/** Milliseconds before a new screen can be answered: who is still typing or tapping chooses nothing by accident. */
const CALM_DOWN = 900;

const now = () => dayKey(new Date());
const rng = Math.random;
export const villageOpen = (p: Profile): boolean => !!p.stages[OPENS];
/** Whether the map points to it: not when the day is done, and not after enough breaks for one day. */
export const villageCalls = (p: Profile): boolean => ordersDone(p.daily, now()) < ORDERS && !(p.breaksToday[0] === now() && p.breaksToday[1] >= ENOUGH_BREAKS);

/** The first order is a game that is already open, with words for today; so no rooms that are about names. */
function packStage(p: Profile, game: GameKind): Stage {
  return { ...arcadeStage(game, t.daily.orders[0]!, STAGES.filter((x) => p.stages[x.id])), id: ROUND + game, friends: undefined, names: undefined, capitals: undefined };
}

/** Somebody to race against, if the player would like to; otherwise the third order is a calm ride. */
const canChase = (p: Profile, d: Daily): boolean => p.timed && !touch.on && canRace(knownBy(p), p.attempts) && ghostSpeed(d, 'gewoon') > 0;

/** Starts the next order. */
function startOrder(p: Profile, d: Daily, customer: Customer): void {
  const known = knownBy(p), letters = known.replace(/[^a-z]/g, ''), order = d.today.stars.length, partsBefore = kartParts(d);
  let stage: Stage, nextWord: (() => string) | undefined;
  if (order === 0) {
    const game = d.today.offers.find((o) => o.customer === customer.id)!.game;
    stage = packStage(p, game);
    nextWord = bag(packWords(letters, d.focus.letters, PACKING[game]!, rng), rng);
  } else {
    const racing = order === 2 && canRace(letters, p.attempts), kind = order === 1 ? 'practice' : racing ? 'race' : 'calm';
    const lines = order === 1 ? practiceLines(known, d, rng) : [racing ? raceLine(letters, p.attempts, d, rng) : calmLine(letters, rng)];
    const speed = canChase(p, d) ? ghostSpeed(d) : 0;
    stage = {
      id: racing ? RACE : RIDE, game: 'rit', title: order === 2 && !speed ? t.daily.calm : t.daily.orders[order]!, goal: t.daily.goal, newKeys: '', words: lines.flatMap((l) => l.toLowerCase().match(/[a-z]+/g) ?? []),
      scene: 'hal', intro: [], outro: [], at: [0, 0], ...(lines.some((l) => /[A-Z]/.test(l)) && { capitals: true }),
      ride: { kind, lines, customer: customer.id, kart: partsBefore, ...(speed > 0 && { ghost: { speed, name: t.daily.mes[d.me] } }) },
    };
  }
  playOrder(p, stage, {
    nextWord,
    done({ stars, accuracy, hits, tapped, ride }) {
      if (ride) noteRide(d, ride, tapped);
      finishOrder(d, stars, Math.floor(accuracy * 100), hits);
      restUntil = Date.now() + REST * 1000;
    },
    after: (r) => dayScreen(p, r),
  });
}

/** When the hands have rested. */
let restUntil = 0;

const speech = (who: string, ...lines: string[]) => h('div', { class: 'says' }, h('strong', {}, who), ...lines.map((x) => h('p', {}, x)));
const plotOf = (d: Daily, c: Customer, options: Parameters<typeof plotSvg>[3] = {}) => {
  const has = d.village[c.id]?.builds ?? [], extra = (b: BuildId) => EXTRAS.some((e) => e.id === b);
  return plotSvg(c.id, has.filter((b) => !extra(b)), has.filter(extra), options);
};
const starsRow = (n: number) => h('span', { class: 'order-stars', 'aria-label': `${n} ${t.stars}` }, '★'.repeat(n), h('i', {}, '★'.repeat(Math.max(0, 3 - n))));
const kartSvg = (p: Profile, parts: number) => s('svg', { viewBox: '-120 -130 250 185', class: 'kart-view', 'aria-hidden': 'true' }, markup(kartMarkup(parts, heroMarkup(p.character))));

/** Which earlier self to ride against. */
function ghostChoice(p: Profile, d: Daily, changed: () => void): HTMLElement {
  return h('fieldset', { class: 'choice ghosts' }, h('legend', {}, t.daily.me), ...([...Object.keys(ME), 'uit'] as Me[]).map((me) =>
    h('label', {}, h('input', { type: 'radio', name: 'me', checked: d.me === me, onchange: () => { d.me = me; store.save(p); changed(); } }), h('span', {}, t.daily.mes[me]))),
  suggestCalm(d) && h('small', {}, t.daily.suggest));
}

/** The day: choose somebody, three orders, build something, evening. With a summary, it comes straight from an order. */
export function dayScreen(p: Profile, just?: Summary): void {
  const d = p.daily ??= newDaily();
  // Who is still busy at midnight can finish what is on the screen.
  if (!just) {
    openDay(d, now(), knownBy(p), p.attempts, openGames(p), rng);
    store.save(p);
  }
  const customer = customerOf(d.today.customer), { stars } = d.today, today = () => d.today.day === now();
  let timer = 0, leaveTimer = 0;
  /**
   * `answers`: the buttons that wait a moment. `first` gets the focus; without it, Tab or an arrow key has to pick one.
   * `leave` stops for today: on a phone it lies under the keys, so it waits too, but never for the rest of the hands.
   */
  const page = (cls: string, title: string, answers: { buttons: HTMLButtonElement[]; first?: boolean; wait?: number; leave?: HTMLButtonElement }, ...body: (Node | false | null | undefined)[]) => {
    const back = () => mapScreen(p), { buttons, first, wait = CALM_DOWN, leave } = answers;
    [...buttons, ...(leave ? [leave] : [])].forEach((b) => { b.disabled = true; });
    show(h('main', { class: `screen page day ${cls}` },
      h('header', { class: 'bar' }, h('h1', {}, title), h('nav', { class: 'row end' },
        h('button', { class: 'btn', onclick: () => villageScreen(p) }, t.daily.village), h('button', { class: 'btn', onclick: () => growthScreen(p) }, t.daily.growth), h('button', { class: 'btn', onclick: back }, t.toMap))), ...body),
    { onKey: (e) => {
      if (e.key === 'Escape') return back();
      const way = ['ArrowRight', 'ArrowDown'].includes(e.key) ? 1 : ['ArrowLeft', 'ArrowUp'].includes(e.key) ? -1 : 0, on = document.activeElement;
      // A key that is held down chooses nothing, and a space on nothing does not scroll.
      if ((e.key === 'Enter' || e.key === ' ') && (e.repeat || !on || on === document.body || on.matches('.answers'))) return e.preventDefault();
      if (!way || buttons.length < 2 || buttons[0]!.disabled || on?.matches('input')) return;
      e.preventDefault();
      const at = buttons.findIndex((b) => b === on);
      buttons[at < 0 ? (way > 0 ? 0 : buttons.length - 1) : (at + way + buttons.length) % buttons.length]!.focus();
    }, onLeave: () => { clearTimeout(timer); clearTimeout(leaveTimer); } });
    if (leave) leaveTimer = window.setTimeout(() => { leave.disabled = false; }, CALM_DOWN);
    timer = window.setTimeout(() => { buttons.forEach((b) => { b.disabled = false; }); if (first) buttons[0]!.focus({ preventScroll: true }); rested(); }, wait);
  };
  let rested = () => {};
  const won = just && h('div', { class: 'gains' }, h('div', { class: 'stars small-stars', 'aria-label': `${just.stars} ${t.stars}` }, ...[1, 2, 3].map((n) => h('i', { class: n <= just.stars ? 'on' : '' }, '★'))), ...gainsOf(p, just));
  const finds = just && (just.fresh.length > 0 || just.parts.length > 0) && h('div', { class: 'finds' }, ...findsOf(p, just));

  if (!customer) {
    const buttons = d.today.offers.map(({ customer: id, game }) => {
      const c = customerOf(id)!;
      return h('button', { class: 'offer', onclick: () => { if (today()) { choose(d, id); store.save(p); } dayScreen(p); } },
        plotOf(d, c), h('strong', {}, c.name), h('p', {}, d.village[id] ? c.more : c.problem), h('span', { class: 'offer-game' }, `${ICONS[game]} ${t.daily.first(t.games[game])}`));
    });
    return page('choose-day', t.daily.title, { buttons }, h('p', { class: 'tip' }, t.daily.choose), h('div', { class: 'offers answers', tabindex: -1, autofocus: true }, ...buttons), clockChoice(p));
  }
  if (d.today.build) return evening();
  if (stars.length === ORDERS) {
    const buttons = ideasFor(d, customer).map((b) =>
      h('button', { class: 'idea', onclick: () => { build(d, b.id); store.save(p); sound.win(); evening(true); } },
        s('svg', { viewBox: '-85 -145 170 155', 'aria-hidden': 'true' }, markup(buildMarkup(b.id))), h('strong', {}, b.name)));
    return page('build-day', t.daily.title, { buttons }, won, speech(customer.name, t.daily.build), h('div', { class: 'ideas answers', tabindex: -1, autofocus: true }, ...buttons), finds);
  }

  const order = stars.length, chase = canChase(p, d), before = returning(d, customer);
  const third = () => (chase && d.me !== 'uit' ? [t.daily.orders[2]!, t.daily.ordersHelp[2]!] : [t.daily.calm, t.daily.calmHelp]) as [string, string];
  const names = [t.daily.orders[0]!, t.daily.orders[1]!, third()[0]];
  const game = d.today.offers.find((o) => o.customer === customer.id)!.game;
  const helps = [t.daily.ordersHelp[0]!, t.daily.ordersHelp[1]!, third()[1]];
  const words = order === 1 ? [t.daily.halfway] : order === 2 ? [t.daily.almost] : before ? [before.use, before.answer, customer.more] : [customer.problem];
  // Who comes back to this screen on another day starts that day.
  const go = () => (today() ? startOrder(p, d, customer) : dayScreen(p));
  // Somebody who goes on can have a small exercise here; not before the first order, because nothing was typed yet.
  const begin = h('button', { class: 'btn primary large', onclick: () => (today() ? withBreak(p, go, order > 0) : go()) }, order ? t.daily.go : t.daily.start);
  const wait = h('p', { class: 'hands', 'aria-live': 'polite' });
  // A small exercise or a movement break is rest enough.
  const left = order && !(p.breaksOn && session.due(true)) ? restUntil - Date.now() : 0;
  if (left > 0) {
    wait.textContent = `👐 ${t.daily.rest}`;
    wait.classList.add('busy');
    rested = () => { wait.textContent = t.daily.restDone; wait.classList.remove('busy'); };
  }
  const parcels = names.map((name, i) => h('li', { class: i < order ? 'done' : i === order ? 'now' : '' },
    s('svg', { viewBox: '-40 -72 80 78', 'aria-hidden': 'true' }, markup(parcelMarkup(['#ff8a3d', '#4aa8ff', '#a77bff'][i]))),
    h('div', {}, h('strong', {}, i ? name : `${name}: ${t.games[game]}`), i < order ? starsRow(stars[i]!) : h('small', {}, helps[i]!))));
  /** Riding alone is no race, so then it is not called one. */
  const rename = () => { const [name, help] = third(); parcels[2]!.querySelector('strong')!.textContent = name; parcels[2]!.querySelector('small')!.textContent = help; };
  const leave = order > 0 ? h('button', { class: 'btn quiet', onclick: homeScreen }, t.daily.done) : undefined;
  page('orders-day', t.daily.title, { buttons: [begin], first: true, wait: Math.max(CALM_DOWN, left), leave }, won,
    h('div', { class: 'day-main' },
      h('div', { class: 'day-plot' }, plotOf(d, customer, { wave: order > 0 }), speech(customer.name, ...words)),
      h('ol', { class: 'parcels' }, ...parcels)),
    order === 2 && partLine(),
    order === 2 && chase && ghostChoice(p, d, rename),
    h('div', { class: 'row day-go' }, wait, begin, leave), finds);

  /** What the kart got today. */
  function partLine(): HTMLElement | undefined {
    const n = kartParts(d);
    return n > d.today.kart ? h('p', { class: 'streak-line part-line' }, t.daily.partNew(n > KART_PARTS ? t.daily.paint : t.daily.parts[n - 1]!)) : undefined;
  }

  function evening(fresh = false): void {
    const c = customer!, n = noteOf(d, p.attempts, p.timed);
    const note = n.kind === 'step' ? t.daily.note.step : n.kind === 'letter' ? t.daily.note.letter(n.letter, n.from, n.to) : n.kind === 'line' ? t.daily.note.line(n.from, n.to)
      : n.kind === 'right' ? t.daily.note.right(n.right) : t.daily.note.letters(n.letters);
    const done = h('button', { class: 'btn primary large', onclick: homeScreen }, t.daily.done);
    const more = h('button', { class: 'btn quiet', onclick: () => withBreak(p, () => arcadeScreen(p), true) }, t.daily.more);
    page('evening-day', t.daily.evening, { buttons: [done, more], first: true },
      h('div', { class: 'day-plot' }, plotOf(d, c, { night: true, fresh, wave: true }), speech(c.name, questionOf(d, c)), h('small', {}, t.daily.tomorrow(c.name))),
      h('p', { class: 'day-note' }, heroSvg(p.character), h('span', {}, note)),
      partLine(),
      h('div', { class: 'row day-go' }, done, more));
  }
}

/** Everybody who lives in the village, with what the player built there. */
export function villageScreen(p: Profile): void {
  const d = p.daily ?? newDaily(), back = () => dayScreen(p);
  show(h('main', { class: 'screen page' },
    h('header', { class: 'bar' }, h('h1', {}, t.daily.village), h('button', { class: 'btn', autofocus: true, onclick: back }, t.back)),
    h('p', {}, t.daily.villageHelp),
    h('ul', { class: 'village' }, ...CUSTOMERS.map((c) => {
      const met = !!d.village[c.id];
      return h('li', {}, plotOf(d, c, { secret: !met }), h('strong', {}, met ? c.name : t.daily.somebody));
    }))), { onKey: (e) => { if (e.key === 'Escape') back(); } });
}

/** A column for each week, with the number on top. */
function weekChart(weeks: Week[], unit: string, step: number): HTMLElement[] {
  const number = new Intl.NumberFormat('nl-NL'), date = new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const top = step * 2, day = (w: Week) => date.format(w.monday * 86_400_000);
  return [
    h('p', { class: 'help' }, unit),
    h('div', { class: 'plot', role: 'img', 'aria-label': `${unit}: ${weeks.map((w) => `${day(w)} ${number.format(w.value)}`).join(', ')}` },
      ...[0, step, top].map((v) => h('span', { class: 'gridline', style: `bottom:${(v / top) * 100}%` }, number.format(v))),
      h('div', { class: 'columns' }, ...weeks.map((w, i) => h('div', { class: 'column' }, h('i', { style: `height:${(w.value / top) * 100}%` }, h('b', {}, number.format(w.value))),
        (weeks.length <= 5 || (weeks.length - 1 - i) % 3 === 0) && h('small', {}, day(w)))))),
  ];
}

/** The player's own progress. Nobody else gets to see this: not on the home screen, and nothing to compare with. */
export function growthScreen(p: Profile): void {
  const d = p.daily ?? newDaily(), back = () => dayScreen(p), rights = growth(d.rights, 'right'), weeks = growth(d.races, 'speed');
  const most = Math.max(...weeks.map((w) => w.value), 1), step = [25, 50, 100, 150, 200].find((x) => most <= x * 2) ?? Math.ceil(most / 200) * 100;
  const part = (title: string, ...body: Node[]) => h('section', { class: 'facts' }, h('header', {}, h('h2', {}, title)), ...body);
  show(h('main', { class: 'screen page growth' },
    h('header', { class: 'bar' }, h('h1', {}, t.daily.growth), h('button', { class: 'btn', autofocus: true, onclick: back }, t.back)),
    h('div', { class: 'overview' },
      part(t.daily.kart, kartSvg(p, kartParts(d)), h('p', { class: 'take' }, t.daily.partNext(ridesToPart(d)))),
      part(t.daily.right, ...(rights.length ? [...weekChart(rights, t.daily.rightUnit, 50), h('p', { class: 'help' }, t.daily.rightHelp)] : [h('p', { class: 'take' }, t.daily.rightSoon)])),
      // Not every player gets this one, so nothing is said about it before it is there.
      weeks.length > 0 && part(t.daily.speed, ...weekChart(weeks, t.daily.speedUnit, step), h('p', { class: 'help' }, t.daily.speedHelp))),
    h('p', { class: 'small' }, t.healthHelp)), { onKey: (e) => { if (e.key === 'Escape') back(); } });
}
