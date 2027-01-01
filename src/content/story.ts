/** The language of story scenes: short lines, and stage directions that carry the rest. */
export type Actor = 'hero' | 'spekkie' | 'karamel' | 'drop' | 'kolos' | 'vlek' | 'schim' | 'gorgel' | 'reiger' | 'kikker' | 'mol' | 'draak' | 'bui' | 'poes' | 'slaappoes' | 'kleurvlek' | 'huilvlek' | 'florus' | 'slurper' | 'blijkolos';
export type Backdrop = 'hal' | 'machine' | 'siroop' | 'band' | 'deur' | 'rivier' | 'steiger' | 'moeras' | 'brouwerij' | 'vulkaan' | 'mijn' | 'krater' | 'nacht' | 'wolken' | 'kasteel' | 'storm' | 'labyrint' | 'dropkelder' | 'toren' | 'torenkamer';

export type Cue =
  /** Enter; `at` is the place on stage from 0 (left) to 100 (right). */
  | { in: Actor; at: number; from?: 'left' | 'right' | 'up' }
  | { out: Actor; to: 'left' | 'right' }
  | { go: Actor; at: number }
  | { act: Actor; do: 'jump' | 'shake' | 'spin' | 'grow' | 'faint' }
  /** Somebody changes into another drawing at the same place: waking up, or getting colour back. */
  | { turn: Actor; into: Actor }
  | { grey: Actor; on: boolean }
  /** `letter`: a golden letter on top, for a page of the diary. */
  | { prop: string; at: number; letter?: string }
  | { clear: true }
  | { light: boolean }
  | { quake: true };

export interface Beat { cues?: Cue[]; who?: Actor; text?: string }

/** Longest line that still reads at a glance. */
export const MAX_LINE = 70;
