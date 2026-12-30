import type { Stage } from '../content/world1';
import type { Profile } from '../core/profile';

/** What the play screen offers to a mini game. */
export interface GameApi {
  stage: Stage;
  profile: Profile;
  /** 1 is normal; lower is slower. Multiply speeds by this. */
  tempo: number;
  nextWord(): string;
  /** Record a good letter; returns the current combo. */
  hit(ch: string): number;
  /** Record a mistake: the letter that was expected and the one typed. */
  miss(expected: string, typed: string): void;
  /** Which key to light up ('' for none). */
  expect(ch: string): void;
  /** `detail` holds game-specific numbers for the play data. */
  finish(won: boolean, feats?: string[], detail?: Record<string, number>): void;
}

export interface Game {
  el: Element;
  key(ch: string): void;
  /** Called every frame with the elapsed seconds. */
  tick(dt: number): void;
}

export const W = 1000;
export const H = 500;
