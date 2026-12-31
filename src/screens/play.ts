import { t } from '../content/nl';
import type { Beat } from '../content/story';
import type { GameKind, Stage } from '../content/stage';
import { CLUES, knownKeys, STAGES } from '../content/worlds';
import { unlockAchievements } from '../core/achievements';
import { sound } from '../core/audio';
import { levelOf } from '../core/level';
import { PACE_START, Pacer } from '../core/pace';
import { openParts, partOf, type Part } from '../core/parts';
import { applyRound, BREWS_KEPT, HARD_LETTER, passRoom, TEMPO, type Profile } from '../core/profile';
import { session } from '../core/session';
import { store } from '../core/store';
import { dayKey, streakOf } from '../core/streak';
import { Recorder, telemetry, type PlayRecord } from '../core/telemetry';
import { fingerFor, hintDelay, starsFor, wordPicker } from '../core/typing';
import { GAMES } from '../games';
import { show } from '../ui/app';
import { heroSvg } from '../ui/character';
import { h, modal } from '../ui/dom';
import { Keyboard } from '../ui/keyboard';
import { playScene } from '../ui/scene';
import { arcadeScreen } from './arcade';
import { withBreak } from './break';
import { createScreen } from './create';
import { mapScreen } from './map';

/** After this many losses in a row the secret passage opens. */
const LOSSES_FOR_PASSAGE = 2;
/** After a mistake, the key lights up at once this many times. */
const HELP_TURNS = 3;

/** Games with a clock, so with a pace that adapts. */
const PACED: GameKind[] = ['splash', 'hap', 'bellen', 'kart', 'boss'];

const losses = new Map<string, number>();
const isArcade = (stage: Stage) => !STAGES.includes(stage);
const known = (p: Profile, stage: Stage) =>
  isArcade(stage) ? STAGES.filter((s) => p.stages[s.id]).map((s) => s.newKeys).join('') : knownKeys(stage.id);

/** Runs a room: story and practice the first time, then the game and the result. */
export function playScreen(p: Profile, stage: Stage): void {
  if (isArcade(stage) || p.stages[stage.id]) return game(p, stage);
  story(p, stage, stage.intro, () => (stage.newKeys ? practise(p, stage) : game(p, stage)));
}

function story(p: Profile, stage: Stage, beats: Beat[], done: () => void): void {
  const scene = playScene(stage.scene, beats, p.character, done);
  show(h('main', { class: 'screen story' }, h('h1', { class: 'visually-hidden' }, stage.title), scene.el), { onKey: scene.onKey, onLeave: scene.stop });
}

const letterKey = (e: KeyboardEvent) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);

type Outcome = Pick<PlayRecord, 'kind' | 'outcome' | 'seconds' | 'bestCombo' | 'detail'> & Partial<PlayRecord>;

function record(p: Profile, stage: Stage, recorder: Recorder, o: Outcome): void {
  telemetry.add({
    player: p.id, at: new Date().toISOString(), version: __APP_VERSION__, stage: stage.id,
    tempo: p.tempo, timed: p.timed, keyboardShown: p.showKeyboard, ...recorder.summary(), ...o, seconds: Math.round(o.seconds),
  });
}

/** Each new letter three times in a row, then mixed with letters that are already known. */
function practise(p: Profile, stage: Stage): void {
  const fresh = [...stage.newKeys];
  const all = [...knownKeys(stage.id)].filter((c) => fresh.length > 1 || !fresh.includes(c));
  const mix = Array.from({ length: 4 }, (_, i) => [fresh[i % fresh.length]!, all[Math.floor(Math.random() * all.length)]!]).flat();
  const drill = [...fresh.flatMap((c) => [c, c, c]), ...mix];
  const keyboard = new Keyboard(knownKeys(stage.id), true);
  const big = h('div', { class: 'bigkey' });
  const tip = h('p', { class: 'tip', 'aria-live': 'polite' });
  const dots = h('div', { class: 'dots' }, ...drill.map(() => h('i')));
  const recorder = new Recorder();
  const start = performance.now();
  const clock = () => (performance.now() - start) / 1000;
  let i = 0;
  const draw = () => {
    const ch = drill[i]!;
    big.textContent = ch.toUpperCase();
    big.setAttribute('data-f', fingerFor(ch));
    tip.replaceChildren(t.practise(''), h('strong', {}, t.fingers[fingerFor(ch)]), '. ', 'fj'.includes(ch) ? t.bumps : 'asdjkl'.includes(ch) ? t.homeAgain : t.hopBack);
    keyboard.show(ch);
    [...dots.children].forEach((d, n) => d.classList.toggle('on', n < i));
  };
  draw();
  show(h('main', { class: 'screen practise', 'data-expect': 'practise' },
    h('header', { class: 'bar' }, h('h1', {}, t.newKeys), h('button', { class: 'btn quiet', tabindex: -1, onclick: () => game(p, stage) }, t.skip)),
    big, tip, dots, keyboard.el), {
    onKey(e) {
      if (e.repeat || e.key.length !== 1) return;
      e.preventDefault();
      const ch = letterKey(e);
      if (ch !== drill[i]) { recorder.miss(drill[i]!, ch, clock()); sound.miss(); keyboard.miss(ch); return; }
      recorder.hit(ch, clock());
      sound.hit(i);
      if (++i < drill.length) draw();
      else game(p, stage);
    },
    onLeave() {
      session.practised(Math.min(clock(), 120));
      record(p, stage, recorder, { kind: 'practice', outcome: i >= drill.length ? 'won' : 'quit', seconds: clock(), bestCombo: 0, detail: {} });
    },
  });
}

function game(p: Profile, stage: Stage): void {
  const keyboard = new Keyboard(known(p, stage), p.showKeyboard);
  const recorder = new Recorder();
  const auto = p.tempo === 'auto' && p.timed && PACED.includes(stage.game);
  const paceStart = p.tempo === 'auto' ? p.paces[stage.game] || PACE_START : TEMPO[p.tempo];
  const pacer = new Pacer(paceStart, auto, [...stage.newKeys].some((c) => (p.keys[c]?.hits ?? 0) < 15));
  const hinted = [...known(p, stage)].filter((c) => !hintDelay(p.attempts[c])).join('');
  const help: Record<string, number> = {};
  const comboEl = h('span', { class: 'combo' });
  let combo = 0, bestCombo = 0, hits = 0, misses = 0, time = 0, lastKey = 0, afterMiss = true;
  let paused = false, ended = false, frame = 0, last = performance.now();
  const paceData = () => ({ pace: Math.round(pacer.pace * 100) / 100, paceStart: Math.round(paceStart * 100) / 100, hinted });

  // Games ask for their first key while being created, so the screen must exist already.
  const screen = h('main', { class: 'screen play' });
  const instance = GAMES[stage.game]({
    stage, profile: p,
    get tempo() { return pacer.pace; },
    timed: p.timed,
    struggle: () => pacer.struggle(),
    keepBrew(brew) { p.brews = [...p.brews, brew].slice(-BREWS_KEPT); p.tasted = [...new Set([...p.tasted, ...brew.parts])]; },
    nextWord: stage.words.length ? wordPicker(stage.words, p.keys) : () => '',
    hit(ch) {
      hits++;
      recorder.hit(ch, time);
      // The first letter and the one after a mistake say nothing about speed.
      pacer.hit(afterMiss ? Infinity : time - lastKey);
      lastKey = time;
      afterMiss = false;
      if (help[ch]) help[ch]--;
      bestCombo = Math.max(bestCombo, ++combo);
      sound.hit(combo);
      comboEl.textContent = combo >= 5 ? `${t.combo} ${combo}` : '';
      return combo;
    },
    miss(expected, typed) {
      misses++;
      recorder.miss(expected, typed, time);
      pacer.miss();
      afterMiss = true;
      combo = 0;
      comboEl.textContent = '';
      sound.miss();
      keyboard.miss(typed);
      help[expected] = HELP_TURNS;
      keyboard.show(expected);
    },
    expect(ch, secret) {
      if (screen.getAttribute('data-expect') === ch && !hits) return;
      keyboard.show(secret && !help[ch] ? '' : ch, help[ch] ? 0 : hintDelay(p.attempts[ch]));
      screen.setAttribute('data-expect', ch);
    },
    offer(keys) {
      keyboard.show(keys);
      screen.setAttribute('data-expect', '');
    },
    finish(won, feats = [], detail = {}) {
      if (ended) return;
      ended = true;
      keyboard.show('');
      const accuracy = hits + misses ? hits / (hits + misses) : 1;
      const typing = hits > 0 && stage.game !== 'door';
      const extra = [...feats];
      if (won && typing && misses === 0) extra.push('perfect');
      if (won && typing && !p.showKeyboard && accuracy >= 0.9) extra.push('no-peek');
      if (!won) pacer.struggle();
      if (auto && typing) p.paces[stage.game] = pacer.pace;
      losses.set(p.id + stage.id, won ? 0 : (losses.get(p.id + stage.id) ?? 0) + 1);
      session.played(time);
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
        stageId: stage.id, stars, accuracy, speed, bestCombo, keys: recorder.keys, attempts: recorder.attempts,
        clean: recorder.clean, feats: extra, clue: won ? stage.clue : undefined, day: today,
      });
      // Parts from prizes are announced with the prize.
      const parts = openParts(p).filter((x) => !had.includes(x));
      const fresh = unlockAchievements(p);
      store.save(p);
      if (won) sound.win(); else sound.lose();
      const summary = () => result(p, stage, {
        stars, accuracy, speed, typing: typing && hits > 0, clue: firstClue, fresh, parts, mastered, sweets: recorder.clean,
        levelUp: levelOf(p.sweets).level > level, streak: firstToday ? { ...streakOf(p.days, today), old: bestStreak } : undefined,
      });
      // Short pause so the last move can be seen, unless the player has already left.
      setTimeout(() => { if (screen.isConnected) { if (firstWin && stage.outro.length) story(p, stage, stage.outro, summary); else summary(); } }, (instance.linger ?? 1) * 1000);
    },
  });

  /** Leaving mid-game is worth knowing about, but not when it was opened by accident. */
  const recordQuit = () => {
    if (ended || time < 3) return;
    ended = true;
    record(p, stage, recorder, { kind: 'game', outcome: 'quit', seconds: time, bestCombo, detail: {}, ...paceData() });
  };

  const pauseGame = () => {
    if (paused || ended) return;
    paused = true;
    const dialog = modal(t.paused, [h('p', {}, stage.goal)], [
      { label: t.toMap, run: () => mapScreen(p) },
      { label: t.resume, primary: true },
    ]);
    dialog.querySelector<HTMLElement>('.primary')?.focus();
    dialog.addEventListener('close', () => { paused = false; });
  };

  screen.append(
    h('header', { class: 'bar' }, h('h1', {}, stage.title), h('p', { class: 'goal-line' }, stage.goal), comboEl,
      h('button', { class: 'btn quiet', tabindex: -1, onclick: pauseGame }, t.pause)),
    instance.el, ...(stage.game === 'door' ? [] : [keyboard.el]));

  const loop = (now: number) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!paused && !ended) { time += dt; instance.tick(dt); }
    frame = requestAnimationFrame(loop);
  };
  show(screen, {
    onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); return pauseGame(); }
      if (paused || ended) return;
      if (e.key.length !== 1 && e.key !== 'Backspace') return;
      e.preventDefault();
      if (!e.repeat) instance.key(letterKey(e));
    },
    onLeave() {
      cancelAnimationFrame(frame);
      window.removeEventListener('blur', pauseGame);
      window.removeEventListener('pagehide', recordQuit);
      recordQuit();
    },
  });
  window.addEventListener('blur', pauseGame);
  window.addEventListener('pagehide', recordQuit);
  frame = requestAnimationFrame(loop);
}

interface Summary {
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

function result(p: Profile, stage: Stage, r: Summary): void {
  const won = r.stars > 0;
  const next = STAGES[STAGES.indexOf(stage) + 1];
  const arcade = isArcade(stage);
  const clue = r.clue ? CLUES[r.clue] : undefined;
  const level = levelOf(p.sweets);
  const go = (label: string, run: () => void, cls = 'btn', focus = false) => h('button', { class: cls, autofocus: focus, onclick: () => withBreak(p, run) }, label);
  const retry = () => game(p, stage);
  const onward = () => (next ? playScreen(p, next) : mapScreen(p));
  /** Everything that has been built is finished. */
  const theEnd = won && !arcade && !next;
  const passage = !won && !arcade && !p.stages[stage.id] && (losses.get(p.id + stage.id) ?? 0) >= LOSSES_FOR_PASSAGE;
  const takePassage = () => { passRoom(p, stage.id, stage.clue); store.save(p); onward(); };

  const fun = h('div', { class: 'fun' }, h('span', {}, t.fun), ...['🥱', '🙂', '🤩'].map((face, i) =>
    h('button', { 'aria-label': t.funOptions[i], title: t.funOptions[i], onclick: () => { telemetry.rate(p.id, i + 1); fun.replaceChildren(t.thanks); } }, face)));
  const letters = r.mastered.map((ch) => (p.keys[ch]!.misses >= HARD_LETTER ? t.tamed : t.mastered)(ch === ' ' ? t.spaceBar : ch.toUpperCase()));

  show(h('main', { class: 'screen result' },
    heroSvg(p.character), h('h1', {}, won ? t.won[r.stars - 1]! : t.lost),
    won && h('div', { class: 'stars', 'aria-label': `${r.stars} ${t.stars}` }, ...[1, 2, 3].map((n) => h('i', { class: n <= r.stars ? 'on' : '' }, '★'))),
    (!won || theEnd) && h('p', { class: 'tip' }, theEnd ? t.theEnd : passage ? t.passageText : t.lostText),
    r.typing && h('p', { class: 'numbers' }, h('b', {}, `${Math.floor(r.accuracy * 100)}%`), ` ${t.correct}`, h('b', {}, String(r.speed)), ` ${t.speed}`),
    h('div', { class: 'gains' },
      r.typing && h('span', { class: 'level' }, h('b', {}, r.levelUp ? t.levelUp(level.level) : t.sweets(r.sweets)), h('progress', { max: level.size, value: level.into, 'aria-label': t.level(level.level) })),
      r.streak && h('span', { class: 'streak-line' }, `🔥 ${streakLine(r.streak)}`),
      ...letters.map((line) => h('span', { class: 'streak-line' }, `👑 ${line}`))),
    h('div', { class: 'finds' },
      clue && h('div', { class: 'clue' }, h('span', { class: 'clue-icon' }, clue.icon), h('div', {}, h('small', {}, t.foundClue), h('strong', {}, clue.title), h('p', {}, clue.text))),
      ...r.fresh.map((a) => h('div', { class: 'trophy got' }, h('span', { class: 'clue-icon' }, a.icon),
        h('div', {}, h('small', {}, t.newTrophy), h('strong', {}, a.title), h('p', {}, partOf(a) ? t.newPart(partOf(a)!.option) : a.text)))),
      ...r.parts.map(({ kind, option }) => h('div', { class: 'trophy got' }, heroSvg({ ...p.character, [kind]: option }),
        h('div', {}, h('small', {}, t.newHat), h('strong', {}, option), h('p', {}, t.partLevel(level.level)))))),
    fun,
    h('div', { class: 'row' },
      go(arcade ? t.arcade : t.toMap, () => (arcade ? arcadeScreen(p) : mapScreen(p))),
      (r.parts.length > 0 || r.fresh.some(partOf)) && go(t.hero, () => createScreen(p)),
      won && !arcade && go(t.again, retry),
      passage && go(t.passage, takePassage, 'btn primary large'),
      theEnd ? go(t.arcade, () => arcadeScreen(p), 'btn primary large', true) : won && !arcade ? go(t.next, onward, 'btn primary large', true) : go(t.again, retry, 'btn primary large', true))));
}
