import { t } from '../content/nl';
import type { Stage } from '../content/stage';
import { sound } from '../core/audio';
import type { Ride } from '../core/daily';
import type { Pacer } from '../core/pace';
import type { Brew, Profile, Recipe } from '../core/profile';
import { Recorder } from '../core/telemetry';
import { PLAIN, ShiftJudge, type Press, type ShiftTip } from '../core/shift';
import { hintDelay, isCapital, isShift, shiftFor, wordPicker } from '../core/typing';
import { GAMES } from '../games';
import type { Game } from '../games/types';
import { h } from '../ui/dom';
import { Keyboard } from '../ui/keyboard';
import { touch } from '../ui/touch';

/** Fields narrower than this get the arrangement for phones. */
const SMALL = 700;

/** Milliseconds to read a tip about Shift. */
const TIP_TIME = 2600;

/** Keys around Shift on different keyboards: pressed while reaching for it, so no mistake. */
const AROUND_SHIFT = '<>\\|/?';

/** After a mistake, the key lights up at once this many times. */
const HELP_TURNS = 3;

/** The key that was meant. With Shift still down, the comma and the full stop give other marks, which are different in every country. */
export const letterKey = (e: KeyboardEvent): string => {
  if (e.shiftKey && /^[<>;:]$/.test(e.key)) { if (e.code === 'Comma') return ','; if (e.code === 'Period') return '.'; }
  return e.key.length === 1 ? e.key.toLowerCase() : e.key;
};

interface Setup {
  stage: Stage;
  profile: Profile;
  /** All letters the player knows. */
  letters: string;
  pacer: Pacer;
  keepBrew?(brew: Brew): void;
  keepRecipe?(recipe: Recipe): void;
  keepRide?(ride: Ride): void;
  /** Words in an order of their own, instead of the ones of the stage by chance. */
  nextWord?(): string;
  /** What a tap on a key does; it types, if not given. */
  tap?(ch: string): void;
  /** Called once, when the game is over. */
  finish(won: boolean, feats?: string[], detail?: Record<string, number>): void;
}

/**
 * One go at a mini game: counting, combo, key hints and the frame loop. It saves nothing, so the
 * demo can use it too; what a result is worth is up to the screen that made it.
 */
export class Round {
  readonly screen = h('main', { class: 'screen play' });
  readonly comboEl = h('span', { class: 'combo' });
  /** Short tips about Shift, between the game and the keyboard. */
  readonly tipEl = h('p', { class: 'shift-tip', 'aria-live': 'polite' });
  readonly recorder = new Recorder();
  readonly keyboard: Keyboard;
  readonly game: Game;
  pacer: Pacer;
  hits = 0;
  misses = 0;
  bestCombo = 0;
  /** Seconds played. */
  time = 0;
  paused = false;
  ended = false;
  /** Something was tapped instead of typed. */
  tapped = false;
  private press: Press = PLAIN;
  /** Shift was tapped on the screen; it goes with the next letter. */
  private armed = false;
  private tipTimer = 0;
  private helpShift: (side: string) => void = () => {};
  private combo = 0;
  private lastKey = 0;
  private afterMiss = true;
  private frame = 0;
  private last = performance.now();
  private readonly sizes: ResizeObserver;

  constructor({ stage, profile: p, letters, pacer, keepBrew = () => {}, keepRecipe = () => {}, keepRide = () => {}, nextWord, tap = (ch) => this.tap(ch), finish }: Setup) {
    const pace = () => this.pacer.pace;
    const pressed = () => this.press;
    const names = stage.names?.length ? wordPicker(stage.names, {}) : undefined;
    const help: Record<string, number> = {};
    const judge = new ShiftJudge((side, right) => this.recorder.shift(side, right));
    const lower = (ch: string) => ch.toLowerCase();
    /** Milliseconds before a key lights up. Shift and its letter go together. */
    const wait = (ch: string, usual?: number): number => (isCapital(ch) ? Math.min(wait(lower(ch), usual), wait(shiftFor(ch), usual)) : help[ch] ? 0 : usual ?? hintDelay(p.attempts[ch]));
    /** In a ride, help comes back once. */
    const turns = stage.ride ? 1 : HELP_TURNS;
    this.helpShift = (side) => { help[side] = turns; keyboard.remind(); keyboard.show(this.expected ?? ''); this.screen.classList.remove('no-cap-mark'); };
    const keyboard = this.keyboard = new Keyboard(letters, p.showKeyboard, (ch) => tap(ch), stage.game === 'door');
    this.pacer = pacer;
    // Games ask for their first key while being created, so the screen must exist already.
    this.game = GAMES[stage.game]({
      stage, profile: p, letters,
      get tempo() { return pace(); },
      timed: p.timed,
      struggle: () => this.pacer.struggle(),
      keepBrew, keepRecipe, keepRide,
      get upper() { return pressed().shift !== pressed().caps; },
      nextWord: nextWord ?? (stage.words.length ? wordPicker(stage.words, p.keys) : () => ''),
      nextName: names ?? (() => ''),
      shift: (wanted) => {
        // Without capitals in the room, Shift changes nothing.
        if (!stage.capitals) return true;
        const { go, tip, help: side } = judge.check(wanted, this.press);
        if (tip) this.tip(tip);
        if (side) { this.afterMiss = true; this.helpShift(side); }
        else if (go && isCapital(wanted)) { const code = shiftFor(wanted); if (help[code]) help[code]--; }
        return go;
      },
      hit: (ch) => {
        this.hits++;
        this.recorder.hit(ch, this.time);
        // The first letter and the one after a mistake say nothing about speed.
        this.pacer.hit(this.afterMiss ? Infinity : this.time - this.lastKey);
        this.lastKey = this.time;
        this.afterMiss = false;
        if (help[ch]) help[ch]--;
        this.bestCombo = Math.max(this.bestCombo, ++this.combo);
        sound.hit(this.combo);
        this.comboEl.textContent = this.combo >= 5 ? `${t.combo} ${this.combo}` : '';
        return this.combo;
      },
      miss: (written, typed) => {
        const expected = lower(written);
        this.misses++;
        this.recorder.miss(expected, typed, this.time);
        this.pacer.miss();
        this.afterMiss = true;
        this.combo = 0;
        this.comboEl.textContent = '';
        sound.miss();
        keyboard.miss(typed);
        help[expected] = turns;
        keyboard.show(written);
      },
      forgot: (expected) => {
        this.recorder.forgot(expected);
        this.afterMiss = true;
        help[expected] = turns;
        keyboard.show(expected);
      },
      expect: (ch, secret, usual) => {
        if (this.expected === ch && !this.hits) return;
        keyboard.show(secret && !help[lower(ch)] ? '' : ch, ch ? wait(ch, usual) : 0);
        if (isCapital(ch)) this.screen.classList.toggle('no-cap-mark', wait(shiftFor(ch)) > 0);
        this.screen.setAttribute('data-expect', ch);
      },
      offer: (keys) => {
        keyboard.show(keys, Math.min(...[...keys].map((c) => hintDelay(p.attempts[c]))));
        this.screen.setAttribute('data-expect', '');
      },
      finish: (won, feats, detail) => {
        if (this.ended) return;
        this.ended = true;
        keyboard.show('');
        finish(won, feats, detail);
      },
    });
    this.sizes = new ResizeObserver(([entry]) => {
      const { width, height } = entry!.contentRect, small = width < SMALL && height > 0;
      this.game.el.classList.toggle('small', small);
      this.game.fit?.(small ? width / height : undefined);
    });
  }

  /** The key the game waits for; empty or null when there is none. */
  get expected(): string | null { return this.screen.getAttribute('data-expect'); }

  /** Everything the player types goes through here, wherever the key came from. */
  type(ch: string, press = PLAIN): void {
    if (this.paused || this.ended || (ch === 'Backspace' && !this.game.erases) || (ch === 'Enter' && !this.game.enters)) return;
    if (isCapital(this.expected ?? '') && AROUND_SHIFT.includes(ch)) return this.helpShift(shiftFor(this.expected!));
    this.press = press;
    this.game.key(ch);
  }

  private tip(tip: ShiftTip): void {
    this.tipEl.textContent = (touch.on ? t.touch.shift : t.shift)[tip];
    clearTimeout(this.tipTimer);
    this.tipTimer = window.setTimeout(() => { this.tipEl.textContent = ''; }, TIP_TIME);
  }

  /** A key on the screen; the round is no longer a round of real typing. */
  tap(ch: string): void {
    if (this.paused || this.ended) return;
    this.tapped = true;
    const shift = this.armed;
    this.armed = isShift(ch) && !shift;
    this.keyboard.arm(this.armed);
    if (!isShift(ch)) this.type(ch, { shift, caps: false });
  }

  /** Runs until `stop`. `each` is called every frame, also while paused and after the end. */
  start(each?: (dt: number) => void): void {
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - this.last) / 1000);
      this.last = now;
      // Asked for first, so that `each` can stop the loop.
      this.frame = requestAnimationFrame(loop);
      if (!this.paused && !this.ended) { this.time += dt; this.game.tick(dt); }
      each?.(dt);
    };
    this.frame = requestAnimationFrame(loop);
    this.sizes.observe(this.game.el);
  }

  stop(): void {
    cancelAnimationFrame(this.frame);
    clearTimeout(this.tipTimer);
    this.sizes.disconnect();
    this.keyboard.show('');
  }
}
