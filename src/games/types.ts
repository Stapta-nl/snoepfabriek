import type { Stage } from '../content/stage';
import type { Brew, Profile } from '../core/profile';

/** What the play screen offers to a mini game. */
export interface GameApi {
  stage: Stage;
  profile: Profile;
  /** All letters the player knows here. */
  letters: string;
  /** 1 is normal; lower is slower. Changes while playing, so read it every time. */
  readonly tempo: number;
  /** Report that the player lost a heart, so the game can ease off. */
  struggle(): void;
  nextWord(): string;
  /** Record a good letter; returns the current combo. */
  hit(ch: string): number;
  /** Record a mistake: the letter that was expected and the one typed. */
  miss(expected: string, typed: string): void;
  /** Something was forgotten that costs nothing, such as a comma: no mistake, but the help for it comes back. */
  forgot(expected: string): void;
  /** False when the player chose "Zonder tijd": opponents then move on key presses only. */
  readonly timed: boolean;
  /** Which key to light up ('' for none). `secret`: the player should remember it, so nothing lights up. */
  expect(ch: string, secret?: boolean): void;
  /** Shows where the first keys of several options are, without saying which one is right. */
  offer(keys: string): void;
  /** Keeps a home-made lemonade. */
  keepBrew(brew: Brew): void;
  /** `detail` holds game-specific numbers for the play data. */
  finish(won: boolean, feats?: string[], detail?: Record<string, number>): void;
}

export interface Game {
  el: Element;
  key(ch: string): void;
  /** Called every frame with the elapsed seconds. */
  tick(dt: number): void;
  /**
   * Arranges the game for a small screen, such as a phone; `aspect` is the width of the field divided by its
   * height. Without `aspect` the normal arrangement of W by H comes back. Can happen at any time.
   */
  fit?(aspect?: number): void;
  /** Seconds to keep looking at the end before the result; 1 if not given. */
  readonly linger?: number;
  /** Backspace does something here. In all other games it is ignored: correcting yourself is no mistake. */
  readonly erases?: boolean;
}

export const W = 1000;
export const H = 500;
