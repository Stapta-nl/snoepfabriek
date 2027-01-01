import { t } from '../content/nl';
import type { Stage } from '../content/stage';
import { sound } from '../core/audio';
import type { Pacer } from '../core/pace';
import type { Brew, Profile } from '../core/profile';
import { Recorder } from '../core/telemetry';
import { hintDelay, wordPicker } from '../core/typing';
import { GAMES } from '../games';
import type { Game } from '../games/types';
import { h } from '../ui/dom';
import { Keyboard } from '../ui/keyboard';

/** Fields narrower than this get the arrangement for phones. */
const SMALL = 700;

/** After a mistake, the key lights up at once this many times. */
const HELP_TURNS = 3;

export const letterKey = (e: KeyboardEvent) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);

interface Setup {
  stage: Stage;
  profile: Profile;
  /** All letters the player knows. */
  letters: string;
  pacer: Pacer;
  keepBrew?(brew: Brew): void;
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
  private combo = 0;
  private lastKey = 0;
  private afterMiss = true;
  private frame = 0;
  private last = performance.now();
  private readonly sizes: ResizeObserver;

  constructor({ stage, profile: p, letters, pacer, keepBrew = () => {}, tap = (ch) => this.tap(ch), finish }: Setup) {
    const pace = () => this.pacer.pace;
    const help: Record<string, number> = {};
    const keyboard = this.keyboard = new Keyboard(letters, p.showKeyboard, (ch) => tap(ch), stage.game === 'door');
    this.pacer = pacer;
    // Games ask for their first key while being created, so the screen must exist already.
    this.game = GAMES[stage.game]({
      stage, profile: p, letters,
      get tempo() { return pace(); },
      timed: p.timed,
      struggle: () => this.pacer.struggle(),
      keepBrew,
      nextWord: stage.words.length ? wordPicker(stage.words, p.keys) : () => '',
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
      miss: (expected, typed) => {
        this.misses++;
        this.recorder.miss(expected, typed, this.time);
        this.pacer.miss();
        this.afterMiss = true;
        this.combo = 0;
        this.comboEl.textContent = '';
        sound.miss();
        keyboard.miss(typed);
        help[expected] = HELP_TURNS;
        keyboard.show(expected);
      },
      forgot: (expected) => {
        this.recorder.forgot(expected);
        this.afterMiss = true;
        help[expected] = HELP_TURNS;
        keyboard.show(expected);
      },
      expect: (ch, secret) => {
        if (this.expected === ch && !this.hits) return;
        keyboard.show(secret && !help[ch] ? '' : ch, help[ch] ? 0 : hintDelay(p.attempts[ch]));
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
  type(ch: string): void {
    if (this.paused || this.ended || (ch === 'Backspace' && !this.game.erases)) return;
    this.game.key(ch);
  }

  /** A key on the screen; the round is no longer a round of real typing. */
  tap(ch: string): void {
    if (this.paused || this.ended) return;
    this.tapped = true;
    this.type(ch);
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
    this.sizes.disconnect();
    this.keyboard.show('');
  }
}
