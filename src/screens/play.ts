import { PART_LEVELS } from '../content/character';
import { t } from '../content/nl';
import type { Beat } from '../content/story';
import type { GameKind, Stage } from '../content/stage';
import { withRiddle } from '../content/riddles';
import { arcadeStage, CLUES, knownKeys, STAGES } from '../content/worlds';
import { unlockAchievements } from '../core/achievements';
import { sound } from '../core/audio';
import { levelOf } from '../core/level';
import { PACE_START, Pacer } from '../core/pace';
import { openParts, partName, partOf, type Part } from '../core/parts';
import { noteLetters, type Ride } from '../core/daily';
import { applyRound, BREWS_KEPT, HARD_LETTER, passRoom, RECIPES_KEPT, TEMPO, type Profile } from '../core/profile';
import { session } from '../core/session';
import { store } from '../core/store';
import { dayKey, streakOf } from '../core/streak';
import { Recorder, telemetry, type PlayRecord } from '../core/telemetry';
import { PLAIN, ShiftJudge } from '../core/shift';
import { fingerFor, hintDelay, isCapital, isShift, LEFT, shiftFor, starsFor } from '../core/typing';
import { show } from '../ui/app';
import { recipeCard } from '../ui/recipe';
import { heroSvg } from '../ui/character';
import { clueIcon } from '../ui/clue';
import { h, modal } from '../ui/dom';
import { Keyboard } from '../ui/keyboard';
import { playScene } from '../ui/scene';
import { onShiftTap, pressOf } from '../ui/shift';
import { touch } from '../ui/touch';
import { fullscreenButton, onLeaveFullscreen } from '../ui/window';
import { arcadeScreen } from './arcade';
import { withBreak } from './break';
import { createScreen } from './create';
import { mapScreen } from './map';
import { letterKey, Round } from './round';

/** After this many losses in a row the secret passage opens. */
const LOSSES_FOR_PASSAGE = 2;

/** How much slower the clock runs for who taps. */
const TAP_PACE = 0.75;

/** Games with a clock, so with a pace that adapts. */
const PACED: GameKind[] = ['splash', 'hap', 'bellen', 'kart', 'boss'];

const losses = new Map<string, number>();
const isArcade = (stage: Stage) => !STAGES.includes(stage);
/** All letters of the rooms that are done. */
export const knownBy = (p: Profile): string => STAGES.filter((s) => p.stages[s.id]).map((s) => s.newKeys).join('');
const known = (p: Profile, stage: Stage) => (isArcade(stage) ? knownBy(p) : knownKeys(stage.id));

/** Runs a room: story and practice the first time, then the game and the result. */
export function playScreen(p: Profile, stage: Stage): void {
  if (isArcade(stage) || p.stages[stage.id]) return game(p, stage);
  story(p, stage, stage.intro, () => (stage.newKeys ? practise(p, stage) : game(p, stage)));
}

function story(p: Profile, stage: Stage, beats: Beat[], done: () => void): void {
  const scene = playScene(beats === stage.outro ? stage.outroScene ?? stage.scene : stage.scene, beats, p.character, done);
  show(h('main', { class: 'screen story' }, h('h1', { class: 'visually-hidden' }, stage.title), scene.el), { onKey: scene.onKey, onLeave: scene.stop });
}

type Outcome = Pick<PlayRecord, 'kind' | 'outcome' | 'seconds' | 'bestCombo' | 'detail'> & Partial<PlayRecord>;

function record(p: Profile, stage: Stage, recorder: Recorder, o: Outcome): void {
  telemetry.add({
    player: p.id, at: new Date().toISOString(), version: __APP_VERSION__, stage: stage.id,
    tempo: p.tempo, timed: p.timed, keyboardShown: p.showKeyboard, ...recorder.summary(), ...o, seconds: Math.round(o.seconds),
  });
}

/** A new Shift: press and let go three times, then three capitals of the other hand, then small and capital in turn. */
const SHIFT_DRILL: Record<'left' | 'right', string> = { left: 'MKJkKmMjJnN', right: 'DSGdDsSgGtT' };

/** Each new letter three times in a row, then mixed with letters that are already known. */
function practise(p: Profile, stage: Stage): void {
  const fresh = [...stage.newKeys];
  const all = [...knownKeys(stage.id)].filter((c) => !isShift(c)).filter((c) => fresh.length > 1 || !fresh.includes(c));
  const mix = Array.from({ length: 4 }, (_, i) => [fresh[i % fresh.length]!, all[Math.floor(Math.random() * all.length)]!]).flat();
  const side = fresh.find(isShift);
  const drill = [...fresh.flatMap((c) => [c, c, c]), ...(side ? SHIFT_DRILL[side === LEFT ? 'left' : 'right'] : mix)];
  const keyboard = new Keyboard(knownKeys(stage.id), true, (ch) => {
    tapped = true;
    if (isShift(ch) && isShift(drill[i]!)) return type(drill[i]!);
    const shift = armed;
    keyboard.arm(armed = isShift(ch) && !shift);
    if (!isShift(ch)) type(ch, { shift, caps: false });
  });
  const big = h('div', { class: 'bigkey' });
  const tip = h('p', { class: 'tip', 'aria-live': 'polite' });
  const dots = h('div', { class: 'dots' }, ...drill.map(() => h('i')));
  const recorder = new Recorder();
  const start = performance.now();
  const clock = () => (performance.now() - start) / 1000;
  const judge = new ShiftJudge((key, right) => recorder.shift(key, right));
  let i = 0, tapped = false, armed = false;
  const draw = () => {
    const ch = drill[i]!;
    big.textContent = isShift(ch) ? '⇧' : side ? `${isCapital(ch) ? '⇧' : ''}${ch}` : ch.toUpperCase();
    // What the key is called by a browser, for whoever plays this by a script.
    big.setAttribute('data-key', isShift(ch) ? (ch === LEFT ? 'ShiftLeft' : 'ShiftRight') : ch);
    big.classList.toggle('pair', isCapital(ch));
    const name = !isShift(ch) && t.keyNames[ch] && `${t.keyNames[ch]!.replace(/^./, (c) => c.toUpperCase())}. `;
    big.classList.toggle('mark', !!name);
    big.setAttribute('data-f', fingerFor(ch));
    if (isShift(ch)) tip.replaceChildren(...(touch.on ? [t.touch.shiftTap] : t.shift.tap(t.fingers[fingerFor(ch)]).map((x, n) => (n === 1 ? h('strong', {}, x) : x))));
    else if (isCapital(ch)) tip.replaceChildren(touch.on ? t.touch.shiftLetter : t.shift.letter);
    else if (touch.on) tip.replaceChildren(name || '', t.touch.practise, ' ', h('small', {}, t.touch.finger(t.fingers[fingerFor(ch)])));
    else tip.replaceChildren(name || '', t.practise(''), h('strong', {}, t.fingers[fingerFor(ch)]), '. ', 'fj'.includes(ch) ? t.bumps : 'asdjkl'.includes(ch) ? t.homeAgain : t.hopBack);
    keyboard.show(ch);
    [...dots.children].forEach((d, n) => d.classList.toggle('on', n < i));
  };
  /** Everything the player types goes through here, wherever the key came from. */
  const type = (ch: string, press = PLAIN) => {
    const wanted = drill[i]!;
    if (side && isShift(wanted)) {
      if (ch !== wanted) return keyboard.miss(ch);
      sound.hit(i);
      if (++i < drill.length) draw();
      return;
    }
    if (ch === wanted.toLowerCase()) {
      const { go, tip: said } = side ? judge.check(wanted, press) : { go: true };
      if (said) tip.textContent = (touch.on ? t.touch.shift : t.shift)[said];
      if (!go) return;
    }
    if (ch !== wanted.toLowerCase()) { recorder.miss(wanted.toLowerCase(), ch, clock()); sound.miss(); keyboard.miss(ch); return; }
    recorder.hit(ch, clock());
    sound.hit(i);
    if (++i < drill.length) draw();
    else game(p, stage);
  };
  draw();
  onShiftTap((key) => { if (side && isShift(drill[i]!)) type(key); });
  show(h('main', { class: 'screen practise', 'data-expect': 'practise' },
    h('header', { class: 'bar' }, h('h1', {}, side ? t.newShift : t.newKeys), h('button', { class: 'btn quiet', tabindex: -1, onclick: () => game(p, stage) }, t.skip)),
    big, tip, dots, keyboard.el), {
    onKey(e) {
      if (e.repeat || e.key.length !== 1) return;
      e.preventDefault();
      type(letterKey(e), pressOf(e));
    },
    onLeave() {
      onShiftTap();
      session.practised(Math.min(clock(), 120));
      record(p, stage, recorder, { kind: 'practice', outcome: i >= drill.length ? 'won' : 'quit', seconds: clock(), bestCombo: 0, detail: {}, ...(tapped && { touch: true }) });
    },
  });
}

/** An order of the Bezorgronde: a game whose result goes to the village instead of the usual screen. */
export interface Order {
  nextWord?(): string;
  /** Called before the player is saved. */
  done(o: { stars: number; accuracy: number; hits: number; tapped: boolean; ride?: Ride }): void;
  /** Called when the end of the game has been seen. */
  after(r: Summary): void;
}
export const playOrder = (p: Profile, stage: Stage, order: Order): void => game(p, stage, order);

function game(p: Profile, stage: Stage, order?: Order): void {
  const auto = p.tempo === 'auto' && p.timed && PACED.includes(stage.game);
  // Looking for a letter and tapping it takes longer, so tapping has a pace of its own and never changes the one for typing.
  const tapping = touch.on, paceKey = tapping ? `touch-${stage.game}` : stage.game;
  const paceStart = p.tempo === 'auto' ? p.paces[paceKey] || (tapping ? PACE_START * TAP_PACE : PACE_START) : TEMPO[p.tempo] * (tapping ? TAP_PACE : 1);
  const typed = stage.newKeys + (tapping ? '' : [...stage.words, ...(stage.names ?? [])].join('') + [...(stage.names ?? []), ...(stage.boss?.shields ?? [])].map((x) => shiftFor(x[0]!)).join(''));
  const pacer = new Pacer(paceStart, auto, [...typed.toLowerCase()].some((c) => (isShift(c) ? stage.capitals && (p.attempts[c]?.length ?? 0) < 15 : (p.keys[c]?.hits ?? 0) < 15)));
  const hinted = [...known(p, stage)].filter((c) => !hintDelay(p.attempts[c])).join('');
  const paceData = () => ({ pace: Math.round(pacer.pace * 100) / 100, paceStart: Math.round(paceStart * 100) / 100, hinted, ...(round.tapped && { touch: true }) });

  // The story has its own password; after that the door has a new one every time.
  const room = stage.game === 'door' && (isArcade(stage) || p.stages[stage.id]) ? withRiddle(stage, known(p, stage)) : stage;

  let ride: Ride | undefined;
  const round = new Round({
    stage: room, profile: p, letters: known(p, stage), pacer, nextWord: order?.nextWord,
    keepRide(r) { ride = r; },
    keepBrew(brew) { p.brews = [...p.brews, brew].slice(-BREWS_KEPT); p.tasted = [...new Set([...p.tasted, ...brew.parts])]; },
    keepRecipe(recipe) { p.recipes = [...p.recipes, recipe].slice(-RECIPES_KEPT); },
    finish(won, feats = [], detail = {}) {
      const { hits, misses, time, bestCombo } = round;
      const accuracy = hits + misses ? hits / (hits + misses) : 1;
      const typing = hits > 0 && stage.game !== 'door';
      const extra = [...feats];
      if (won && typing && misses === 0) extra.push('perfect');
      if (won && typing && !p.showKeyboard && !round.tapped && accuracy >= 0.9) extra.push('no-peek');
      if (!won) pacer.struggle();
      if (auto && typing && round.tapped === tapping) p.paces[paceKey] = pacer.pace;
      losses.set(p.id + stage.id, won ? 0 : (losses.get(p.id + stage.id) ?? 0) + 1);
      session.practised(time);
      record(p, stage, recorder, { kind: 'game', outcome: won ? 'won' : 'lost', seconds: time, bestCombo, detail, ...paceData() });

      const today = dayKey(new Date());
      const firstToday = !p.days.includes(today);
      const bestStreak = streakOf(p.days, today).best;
      const firstClue = won && stage.clue && !p.clues.includes(stage.clue) ? stage.clue : undefined;
      const firstWin = won && !p.stages[stage.id]?.stars;
      const level = levelOf(p.sweets).level;
      const speed = time > 0 && typing ? Math.round((hits / time) * 60) : 0;
      const stars = starsFor(won, accuracy);
      const had = openParts(p);
      const mastered = applyRound(p, {
        stageId: stage.id, stars, accuracy, bestCombo,
        // Knowing a letter means finding it with the right finger, so taps leave that alone.
        ...(round.tapped ? { speed: 0, keys: {}, attempts: {}, taps: hits } : { speed, keys: recorder.keys, attempts: recorder.attempts }),
        clean: recorder.clean, feats: extra, clue: won ? stage.clue : undefined, day: today,
      });
      if (p.daily && !round.tapped) noteLetters(p.daily, today, recorder.keys);
      order?.done({ stars, accuracy, hits, tapped: round.tapped, ride });
      // Parts from prizes are announced with the prize.
      const parts = openParts(p).filter((x) => !had.includes(x));
      const fresh = unlockAchievements(p);
      store.save(p);
      if (won) sound.win(); else sound.lose();
      const report: Summary = {
        stars, accuracy, speed, typing: typing && hits > 0, clue: firstClue, fresh, parts, mastered, sweets: recorder.clean,
        levelUp: levelOf(p.sweets).level > level, streak: firstToday ? { ...streakOf(p.days, today), old: bestStreak } : undefined,
      };
      const summary = () => (order ? order.after(report) : result(p, stage, report));
      // Short pause so the last move can be seen, unless the player has already left.
      setTimeout(() => { if (screen.isConnected) { if (firstWin && stage.outro.length) story(p, stage, stage.outro, summary); else summary(); } }, (round.game.linger ?? 1) * 1000);
    },
  });

  const { screen, recorder } = round;

  /** Leaving mid-game is worth knowing about, but not when it was opened by accident. */
  const recordQuit = () => {
    if (round.ended || round.time < 3) return;
    round.ended = true;
    session.practised(round.time);
    record(p, stage, recorder, { kind: 'game', outcome: 'quit', seconds: round.time, bestCombo: round.bestCombo, detail: {}, ...paceData() });
  };

  const pauseGame = () => {
    if (round.paused || round.ended) return;
    round.paused = true;
    const dialog = modal(t.paused, [h('p', {}, touch.goal(room.goal))], [
      { label: t.toMap, run: () => mapScreen(p) },
      { label: t.resume, primary: true },
    ]);
    dialog.querySelector<HTMLElement>('.primary')?.focus();
    dialog.addEventListener('close', () => { round.paused = false; });
  };

  screen.append(
    h('header', { class: 'bar' }, h('h1', {}, stage.title), h('p', { class: 'goal-line' }, touch.goal(room.goal)), round.comboEl,
      h('div', { class: 'row' }, h('button', { class: 'btn quiet', tabindex: -1, onclick: pauseGame }, t.pause), fullscreenButton('btn', { tab: false }))),
    round.game.el, round.tipEl, round.keyboard.el);

  show(screen, {
    onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); return pauseGame(); }
      if (round.paused || round.ended) return;
      if (e.key.length !== 1 && e.key !== 'Backspace' && !(e.key === 'Enter' && round.game.enters)) return;
      e.preventDefault();
      if (!e.repeat) round.type(letterKey(e), pressOf(e));
    },
    onLeave() {
      round.stop();
      window.removeEventListener('blur', pauseGame);
      stopWatching();
      window.removeEventListener('pagehide', recordQuit);
      recordQuit();
    },
  });
  window.addEventListener('blur', pauseGame);
  // Escape pauses, and in full screen it does that too.
  const stopWatching = onLeaveFullscreen(pauseGame);
  window.addEventListener('pagehide', recordQuit);
  round.start();
}

export interface Summary {
  stars: number; accuracy: number; speed: number; typing: boolean; clue?: string;
  fresh: ReturnType<typeof unlockAchievements>;
  /** Parts of the hero that a new level opened. */
  parts: Part[];
  mastered: string[]; sweets: number; levelUp: boolean;
  /** Only after the first game of the day. */
  streak?: ReturnType<typeof streakOf> & { old: number };
}

function streakLine(s: NonNullable<Summary['streak']>): string {
  if (s.current === 1 && s.old > 1) return t.streakNew(s.old);
  return s.saved ? t.streakSaved(s.current) : t.streakGo(s.current);
}

/** Prizes and new parts of the hero. */
export const findsOf = (p: Profile, { fresh, parts }: Summary): HTMLElement[] => [
  ...fresh.map((a) => h('div', { class: 'trophy got' }, h('span', { class: 'clue-icon' }, a.icon),
    h('div', {}, h('small', {}, t.newTrophy), h('strong', {}, a.title), h('p', {}, partOf(a) ? t.newPart(partName(partOf(a)!)) : a.text)))),
  ...parts.map(({ kind, option }) => h('div', { class: 'trophy got' }, heroSvg({ ...p.character, [kind]: option }),
    h('div', {}, h('small', {}, t.newHat), h('strong', {}, partName({ kind, option })), h('p', {}, t.partLevel(PART_LEVELS[kind]?.[option] ?? levelOf(p.sweets).level))))),
];
/** Sweets, the streak and letters that are mastered. */
export function gainsOf(p: Profile, r: Summary): HTMLElement[] {
  const level = levelOf(p.sweets);
  const letters = r.mastered.map((ch) => ((p.keys[ch]?.misses ?? 0) >= HARD_LETTER ? t.tamed : t.mastered)(ch === ' ' ? t.spaceBar : t.keyNames[ch] ?? ch.toUpperCase()));
  return [
    ...(r.typing ? [h('span', { class: 'level' }, h('b', {}, r.levelUp ? t.levelUp(level.level) : t.sweets(r.sweets)), h('progress', { max: level.size, value: level.into, 'aria-label': t.level(level.level) }))] : []),
    ...(r.streak ? [h('span', { class: 'streak-line' }, `🔥 ${streakLine(r.streak)}`)] : []),
    ...letters.map((line) => h('span', { class: 'streak-line' }, `👑 ${line}`)),
  ];
}

function result(p: Profile, stage: Stage, r: Summary): void {
  const won = r.stars > 0;
  const next = STAGES[STAGES.indexOf(stage) + 1];
  const arcade = isArcade(stage);
  const clue = r.clue ? CLUES[r.clue] : undefined;
  const go = (label: string, run: () => void, cls = 'btn', focus = false, mini = false) => h('button', { class: cls, autofocus: focus, onclick: () => withBreak(p, run, mini) }, label);
  const retry = () => game(p, stage);
  const onward = () => (next ? playScreen(p, next) : mapScreen(p));
  /** Everything that has been built is finished. */
  const theEnd = won && !arcade && !next;
  const passage = !won && !arcade && !p.stages[stage.id] && (losses.get(p.id + stage.id) ?? 0) >= LOSSES_FOR_PASSAGE;
  // After a boss the story goes on with what he says at the end, so nobody misses that.
  const takePassage = () => { passRoom(p, stage.id, stage.clue); store.save(p); if (next && stage.game !== 'boss') onward(); else story(p, stage, stage.outro, onward); };

  const fun = h('div', { class: 'fun' }, h('span', {}, t.fun), ...['🥱', '🙂', '🤩'].map((face, i) =>
    h('button', { 'aria-label': t.funOptions[i], title: t.funOptions[i], onclick: () => { telemetry.rate(p.id, i + 1); fun.replaceChildren(t.thanks); } }, face)));

  show(h('main', { class: 'screen result' },
    heroSvg(p.character), h('h1', {}, theEnd ? t.end : won ? t.won[r.stars - 1]! : t.lost),
    won && h('div', { class: 'stars', 'aria-label': `${r.stars} ${t.stars}` }, ...[1, 2, 3].map((n) => h('i', { class: n <= r.stars ? 'on' : '' }, '★'))),
    (!won || theEnd) && h('p', { class: 'tip' }, theEnd ? t.endText : passage ? t.passageText : t.lostText),
    // What somebody made up gets no marks.
    stage.game === 'recept' && won && p.recipes.length > 0 && recipeCard(p.recipes.at(-1)!),
    r.typing && stage.game !== 'recept' && h('p', { class: 'numbers' }, h('b', {}, `${Math.floor(r.accuracy * 100)}%`), ` ${t.correct}`, h('b', {}, String(r.speed)), ` ${t.speed}`),
    h('div', { class: 'gains' }, ...gainsOf(p, r)),
    h('div', { class: 'finds' },
      clue && h('div', { class: 'clue' }, clueIcon(clue), h('div', {}, h('small', {}, t.foundClue), h('strong', {}, clue.title), h('p', {}, clue.text))),
      ...findsOf(p, r)),
    touch.tipDue() && h('p', { class: 'touch-tip' }, t.touch.tip),
    fun,
    h('div', { class: 'row' },
      // A small break only comes between two games: never on the way out, and never before another try after losing.
      theEnd ? go(t.another, () => playScreen(p, arcadeStage('recept', t.games.recept, STAGES)), 'btn', false, true) : go(arcade ? t.arcade : t.toMap, () => (arcade ? arcadeScreen(p) : mapScreen(p)), 'btn', false, arcade && won),
      (r.parts.length > 0 || r.fresh.some(partOf)) && go(t.hero, () => createScreen(p)),
      won && !arcade && !theEnd && go(t.again, retry, 'btn', false, true),
      passage && go(t.passage, takePassage, 'btn primary large'),
      theEnd && go(t.arcade, () => arcadeScreen(p), 'btn', false, true),
      theEnd ? go(t.toMap, () => mapScreen(p), 'btn primary large', true) : won && !arcade ? go(t.next, onward, 'btn primary large', true, true) : go(t.again, retry, 'btn primary large', true, won))));
}
