import { t } from '../content/nl';
import { CLUES, knownKeys, WORLD1, type Stage } from '../content/world1';
import { unlockAchievements } from '../core/achievements';
import { sound } from '../core/audio';
import { applyRound, TEMPO, type Profile } from '../core/profile';
import { store } from '../core/store';
import { Recorder, telemetry, type PlayRecord } from '../core/telemetry';
import { fingerFor, starsFor, wordPicker } from '../core/typing';
import { GAMES } from '../games';
import { show } from '../ui/app';
import { heroSvg } from '../ui/character';
import { dialogue } from '../ui/dialogue';
import { h, modal } from '../ui/dom';
import { Keyboard } from '../ui/keyboard';
import { mapScreen } from './map';

/** Runs a room: story, practising new letters, the game, and the result. */
export function playScreen(p: Profile, stage: Stage, replay = false): void {
  if (replay) return game(p, stage);
  const afterStory = () => (stage.newKeys ? practise(p, stage) : game(p, stage));
  story(p, stage.title, stage.intro, afterStory);
}

function story(p: Profile, title: string, lines: Stage['intro'], done: () => void): void {
  const d = dialogue(lines, done);
  show(h('main', { class: 'screen story' }, h('h1', {}, title), heroSvg(p.character), d.el), { onKey: d.onKey });
}

const letterKey = (e: KeyboardEvent) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);

type Outcome = Pick<PlayRecord, 'kind' | 'outcome' | 'seconds' | 'bestCombo' | 'detail'>;

function record(p: Profile, stage: Stage, recorder: Recorder, o: Outcome): void {
  telemetry.add({
    player: p.id, at: new Date().toISOString(), version: __APP_VERSION__, stage: stage.id,
    tempo: p.tempo, keyboardShown: p.showKeyboard, ...recorder.summary(), ...o, seconds: Math.round(o.seconds),
  });
}

/** Each new letter three times in a row, then a short mix. */
function practise(p: Profile, stage: Stage): void {
  const fresh = [...stage.newKeys];
  const drill = [...fresh.flatMap((c) => [c, c, c]), ...(fresh.length > 1 ? [...fresh, ...fresh] : [])];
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
    tip.replaceChildren(t.practise(''), h('strong', {}, t.fingers[fingerFor(ch)]), '. ', 'fj'.includes(ch) ? t.bumps : t.homeAgain);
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
      record(p, stage, recorder, { kind: 'practice', outcome: i >= drill.length ? 'won' : 'quit', seconds: clock(), bestCombo: 0, detail: {} });
    },
  });
}

function game(p: Profile, stage: Stage): void {
  const keyboard = new Keyboard(knownKeys(stage.id), p.showKeyboard);
  const recorder = new Recorder();
  const comboEl = h('span', { class: 'combo' });
  let combo = 0, bestCombo = 0, hits = 0, misses = 0, time = 0;
  let paused = false, ended = false, frame = 0, last = performance.now();

  // Games ask for their first key while being created, so the screen must exist already.
  const screen = h('main', { class: 'screen play' });
  const instance = GAMES[stage.game]({
    stage, profile: p, tempo: TEMPO[p.tempo],
    nextWord: stage.words.length ? wordPicker(stage.words, p.keys) : () => '',
    hit(ch) {
      hits++;
      recorder.hit(ch, time);
      bestCombo = Math.max(bestCombo, ++combo);
      sound.hit(combo);
      comboEl.textContent = combo >= 5 ? `${t.combo} ${combo}` : '';
      return combo;
    },
    miss(expected, typed) {
      misses++;
      recorder.miss(expected, typed, time);
      combo = 0;
      comboEl.textContent = '';
      sound.miss();
      keyboard.miss(typed);
    },
    expect(ch) {
      keyboard.show(ch);
      screen.setAttribute('data-expect', ch);
    },
    finish(won, feats = [], detail = {}) {
      if (ended) return;
      ended = true;
      const accuracy = hits + misses ? hits / (hits + misses) : 1;
      const typing = stage.words.length > 0;
      const extra = [...feats];
      if (won && typing && misses === 0) extra.push('perfect');
      if (won && typing && !p.showKeyboard && accuracy >= 0.9) extra.push('no-peek');
      const speed = time > 0 && typing ? Math.round((hits / time) * 60) : 0;
      record(p, stage, recorder, { kind: 'game', outcome: won ? 'won' : 'lost', seconds: time, bestCombo, detail });
      const now = new Date();
      const firstClue = won && stage.clue && !p.clues.includes(stage.clue) ? stage.clue : undefined;
      const stars = starsFor(won, accuracy);
      applyRound(p, {
        stageId: stage.id, stars, accuracy, speed, bestCombo, keys: recorder.keys, feats: extra, clue: won ? stage.clue : undefined,
        day: `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`,
      });
      const fresh = unlockAchievements(p);
      store.save(p);
      if (won) sound.win(); else sound.lose();
      const summary = () => result(p, stage, { stars, accuracy, speed, typing, clue: firstClue, fresh });
      // Short pause so the last move can be seen, unless the player has already left.
      setTimeout(() => { if (screen.isConnected) { if (won) story(p, stage.title, stage.outro, summary); else summary(); } }, 1000);
    },
  });

  /** Leaving mid-game is worth knowing about, but not when it was opened by accident. */
  const recordQuit = () => {
    if (ended || time < 3) return;
    ended = true;
    record(p, stage, recorder, { kind: 'game', outcome: 'quit', seconds: time, bestCombo, detail: {} });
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
}

function result(p: Profile, stage: Stage, r: Summary): void {
  const won = r.stars > 0;
  const next = WORLD1[WORLD1.indexOf(stage) + 1];
  const clue = r.clue ? CLUES[r.clue] : undefined;
  const retry = () => game(p, stage);
  const proceed = () => (won && next ? playScreen(p, next) : mapScreen(p));
  const fun = h('div', { class: 'fun' }, h('span', {}, t.fun), ...['🥱', '🙂', '🤩'].map((face, i) =>
    h('button', { 'aria-label': t.funOptions[i], title: t.funOptions[i], onclick: () => { telemetry.rate(p.id, i + 1); fun.replaceChildren(t.thanks); } }, face)));
  show(h('main', { class: 'screen result' },
    heroSvg(p.character), h('h1', {}, won ? t.won[r.stars - 1]! : t.lost),
    won ? h('div', { class: 'stars', 'aria-label': `${r.stars} ${t.stars}` }, ...[1, 2, 3].map((n) => h('i', { class: n <= r.stars ? 'on' : '' }, '★'))) : h('p', {}, t.lostText),
    r.typing && h('p', { class: 'numbers' }, h('b', {}, `${Math.floor(r.accuracy * 100)}%`), ` ${t.correct}`, h('b', {}, String(r.speed)), ` ${t.speed}`),
    won && r.stars < 3 && h('p', { class: 'small' }, t.starHelp),
    h('div', { class: 'finds' },
      clue && h('div', { class: 'clue' }, h('span', { class: 'clue-icon' }, clue.icon), h('div', {}, h('small', {}, t.foundClue), h('strong', {}, clue.title), h('p', {}, clue.text))),
      ...r.fresh.map((a) => h('div', { class: 'trophy got' }, h('span', { class: 'clue-icon' }, a.icon),
        h('div', {}, h('small', {}, t.newTrophy), h('strong', {}, a.title), h('p', {}, a.hat ? t.newHat : a.text))))),
    fun,
    h('div', { class: 'row' },
      h('button', { class: 'btn', onclick: () => mapScreen(p) }, t.toMap),
      won && h('button', { class: 'btn', onclick: retry }, t.again),
      (!won || next) && h('button', { class: 'btn primary large', autofocus: true, onclick: won ? proceed : retry }, won ? t.next : t.again))));
}
