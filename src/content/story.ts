/** The language of story scenes: short lines, and stage directions that carry the rest. */
export type Actor = 'hero' | 'spekkie' | 'karamel' | 'drop' | 'kolos' | 'vlek' | 'schim' | 'gorgel' | 'reiger' | 'kikker' | 'mol' | 'draak';
export type Backdrop = 'hal' | 'machine' | 'siroop' | 'band' | 'deur' | 'rivier' | 'steiger' | 'moeras' | 'brouwerij' | 'vulkaan' | 'mijn' | 'krater';

export type Cue =
  /** Enter; `at` is the place on stage from 0 (left) to 100 (right). */
  | { in: Actor; at: number; from?: 'left' | 'right' | 'up' }
  | { out: Actor; to: 'left' | 'right' }
  | { go: Actor; at: number }
  | { act: Actor; do: 'jump' | 'shake' | 'spin' | 'grow' | 'faint' }
  | { grey: Actor; on: boolean }
  | { prop: string; at: number }
  | { clear: true }
  | { light: boolean }
  | { quake: true };

export interface Beat { cues?: Cue[]; who?: Actor; text?: string }

/** Longest line that still reads at a glance. */
export const MAX_LINE = 70;
