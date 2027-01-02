import { DEFAULT_CHARACTER, type Character } from '../content/character';
import { DEMOS, type Demo } from '../content/demo';
import { t } from '../content/nl';
import { arcadeStage, WORLDS } from '../content/worlds';
import { sound } from '../core/audio';
import { Pacer } from '../core/pace';
import { newProfile } from '../core/profile';
import { store } from '../core/store';
import { fingerFor } from '../core/typing';
import { jolt } from '../games/fx';
import { show } from '../ui/app';
import { portrait } from '../ui/character';
import { h } from '../ui/dom';
import { touch } from '../ui/touch';
import { fullscreenButton } from '../ui/window';
import { createScreen } from './create';
import { aboutLink, homeScreen, newPlayerButton, playerButton } from './home';
import { letterKey, Round } from './round';

/** Players shown next to the demo, the latest first; the rest are on the home screen. */
const PLAYERS = 5;
/** Seconds a caption stays at least. */
const READ = 3.5;
/** The pace somebody starts with after taking over; it follows them from there. */
const GENTLE = 0.45;
/** Seconds the game stands still after taking over, or until the next letter. */
const HOLD = 3;
/** Seconds that "Nu jij!" stays. */
const WELCOME = 5;
/** Seconds without a key before the demo goes on by itself, while playing and on the end screen. */
const AWAY = 20, AWAY_END = 40;

const HOME_ROW = 'asdfghjkl';

/** Types like a child who has practised: about two letters per second, uneven, now and then wrong. */
class Robot {
  private wait = 1.6;
  private last = '';
  /** Make a mistake with the next letter, for a caption about it. */
  slip = false;

  constructor(private readonly round: Round) {}

  tick(dt: number): void {
    if ((this.wait -= dt) > 0) return;
    const { screen, keyboard, game, misses, ended } = this.round;
    const full = screen.querySelector('.ready.show');
    // Look at the full bar first, then press the space bar.
    if (full && !full.hasAttribute('data-seen')) { full.setAttribute('data-seen', ''); this.wait = 1.8; return; }
    if (!full) screen.querySelector('[data-seen]')?.removeAttribute('data-seen');
    const right = full ? ' ' : this.round.expected;
    if (!right || ended) { this.wait = 0.2; return; }
    const i = HOME_ROW.indexOf(right);
    const wrong = !full && (this.slip || Math.random() < 0.02) ? HOME_ROW[i + (i > 0 && Math.random() < 0.5 ? -1 : 1)] ?? 'k' : '';
    const ch = wrong || right;
    const key = keyboard.el.querySelector(`[data-k="${ch}"]`);
    if (key) jolt(key, 'tapped');
    game.key(ch);
    const missed = this.round.misses > misses;
    if (missed) this.slip = false;
    // Reading a new word takes a moment, and so does noticing a mistake.
    const reading = ![...screen.querySelectorAll('.typed')].some((x) => x.textContent);
    this.wait = 0.32 + Math.random() * 0.22 + (missed ? 0.75 : 0) + (reading ? 0.3 : 0) + (fingerFor(ch) === fingerFor(this.last || ' ') ? 0.08 : 0);
    this.last = ch;
  }
}

/**
 * The opening screen, like an arcade cabinet: the real games play by themselves until somebody types.
 * The players stay next to it all the time. Nothing here is saved.
 */
export function attractScreen(): void {
  let turn = 0, round: Round | undefined, stopped = false;
  /** Seconds since the last key press of a person who took over. */
  let quiet = 0, away = AWAY;
  const spot = h('div', { class: 'attract-spot' });
  const recent = [...store.profiles].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, PLAYERS);
  const shell = h('div', { class: 'attract', onpointerdown: () => { quiet = 0; } }, spot,
    h('nav', { class: 'attract-side', 'aria-label': t.demo.own }, h('p', { class: 'attract-logo' }, t.title),
      h('h2', {}, t.demo.own), ...recent.map((p) => playerButton(p)), newPlayerButton(),
      fullscreenButton('btn', { words: true }),
      h('button', { class: 'btn quiet', onclick: homeScreen }, store.profiles.length > PLAYERS ? t.demo.all(store.profiles.length) : t.demo.home), aboutLink('btn quiet')));

  /** Everything that is typed goes through here, wherever the key came from: it takes over or plays. */
  let type: (ch: string) => void = () => {};

  /** Shows one game. `mine`: somebody plays it from the start. */
  function demo(mine: boolean): void {
    const { game, pace, seconds, cues, hero }: Demo = DEMOS[turn % DEMOS.length]!;
    // A player of its own that is never saved.
    const profile = newProfile('demo', { ...DEFAULT_CHARACTER, ...hero } as Character);
    const stage = arcadeStage(game, t.games[game], [...WORLDS[0]!.stages]);
    round?.stop();
    const now = round = new Round({ stage, profile, letters: WORLDS[0]!.keys, pacer: new Pacer(mine ? GENTLE : pace, mine), tap: (ch) => type(ch), finish: () => { over = 0; } });
    const robot = new Robot(now);
    const say = h('p', { 'aria-live': 'polite' });
    const bubble = h('div', { class: 'demo-say' }, portrait('spekkie'), say);
    const invite = h('p', { class: 'demo-invite' }, touch.on ? t.touch.join : t.demo.join);
    let time = 0, next = 0, said = -READ, taken = 0, hold = 0;
    let over: number | undefined;

    function welcome(): void {
      sound.mute(false);
      sound.power();
      quiet = 0;
      away = AWAY;
      taken = time;
      shell.setAttribute('data-by', 'you');
      bubble.classList.add('welcome');
      say.textContent = t.demo.yours;
      invite.textContent = touch.on ? t.touch.go : t.demo.go;
    }

    function takeOver(ch: string): void {
      mine = true;
      now.pacer = new Pacer(GENTLE, true);
      hold = HOLD;
      now.paused = true;
      // Space must play from now on, not press a button that still had the focus.
      (document.activeElement as HTMLElement | null)?.blur();
      welcome();
      // A key that does not fit was only meant to join in.
      if (ch === now.expected) now.game.key(ch);
    }

    function each(dt: number): void {
      time += dt;
      if (mine) {
        if (over !== undefined && (over += dt) >= (now.game.linger ?? 1)) return end(now);
        if ((quiet += dt) >= away) return forward(false);
        if (hold > 0 && (hold -= dt) <= 0) now.paused = false;
        if (time - taken >= WELCOME && bubble.classList.contains('welcome')) { bubble.classList.remove('welcome'); say.textContent = touch.goal(stage.goal); }
        return;
      }
      if (time >= seconds) return forward(false);
      const cue = cues[next];
      if (cue && time - said >= READ && (typeof cue.at === 'number' ? time >= cue.at : now.screen.querySelector(cue.at))) {
        const before = now.misses;
        robot.slip ||= !!cue.slip;
        robot.tick(dt);
        // A caption about a mistake waits for the mistake.
        if (cue.slip && now.misses === before) return;
        say.textContent = touch.on && cue.tapText || cue.text;
        said = time;
        next++;
        return;
      }
      robot.tick(dt);
    }

    type = (ch) => {
      if (mine) {
        if (ch.length !== 1 || now.ended) return;
        quiet = 0;
        hold = 0;
        now.paused = false;
        return now.type(ch);
      }
      if (/^[\p{L} ]$/u.test(ch) && !now.ended) takeOver(ch);
    };

    now.screen.append(h('header', { class: 'demo-bar' }, h('h1', {}, h('small', {}, t.demo.tag), stage.title), bubble, now.comboEl), now.game.el, invite, now.keyboard.el);
    now.game.el.addEventListener('click', () => jolt(invite, 'nudged'));
    shell.setAttribute('data-demo', game);
    shell.setAttribute('data-by', 'robot');
    sound.mute(true);
    spot.replaceChildren(now.screen);
    if (mine) welcome();
    now.start(each);
  }

  /** On to the next game. */
  function forward(mine: boolean): void {
    if (stopped) return;
    turn++;
    demo(mine);
  }

  /** Friendly whatever the outcome. The loop keeps running, to notice that nobody is there any more. */
  function end(done: Round): void {
    done.stop();
    done.screen.setAttribute('data-expect', '');
    quiet = 0;
    away = AWAY_END;
    sound.win();
    type = () => { quiet = 0; };
    // No autofocus: whoever is still typing must not press a button with the space bar.
    spot.replaceChildren(h('main', { class: 'screen result demo-end' }, portrait('spekkie'), h('h1', {}, t.demo.done), h('p', { class: 'tip' }, t.demo.doneText), touch.tipDue() && h('p', { class: 'touch-tip' }, t.touch.tip),
      h('div', { class: 'row' }, h('button', { class: 'btn large', onclick: () => forward(true) }, t.demo.more), h('button', { class: 'btn primary large', onclick: () => createScreen() }, t.demo.make))));
    done.start((dt) => { if ((quiet += dt) >= away) forward(false); });
  }

  show(shell, {
    onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); return homeScreen(); }
      // Buttons keep their own keys.
      if ((e.key === ' ' || e.key === 'Enter') && (e.target as Element).closest?.('button')) return;
      if (e.key.length === 1) e.preventDefault();
      if (!e.repeat) type(letterKey(e));
    },
    onLeave() {
      stopped = true;
      round?.stop();
      sound.mute(false);
    },
  });
  demo(false);
}
