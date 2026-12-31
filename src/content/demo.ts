import type { Character } from './character';
import { t } from './nl';
import type { GameKind } from './stage';

/** `at`: seconds from the start, or something that must be visible first. `slip`: said when the simulated player makes a mistake. */
export interface Cue { at: number | string; text: string; /** For who taps, when `text` does not fit. */ tapText?: string; slip?: boolean }

export interface Demo {
  /** Played with the letters of world 1, so that a beginner can take over. */
  game: GameKind;
  pace: number;
  /** How long it plays before the next one. */
  seconds: number;
  hero: Partial<Character>;
  cues: Cue[];
}

/** The games of the opening screen, in order: choose ones that look different. See docs/new-world.md. */
export const DEMOS: Demo[] = [
  { game: 'splash', pace: 0.9, seconds: 16, hero: { shape: 'winegum', color: 'framboos', eyes: 'blij' },
    cues: [{ at: 0, text: t.demo.magic }, { at: 5, text: t.demo.keys, tapText: t.touch.keys }, { at: 10, text: t.demo.mistake, slip: true }] },
  { game: 'kart', pace: 0.9, seconds: 18, hero: { shape: 'kat', color: 'citroen', eyes: 'stoer', hat: 'pet' },
    cues: [{ at: 0, text: t.demo.kart }, { at: '.plate.gold', text: t.demo.gold }, { at: 12.5, text: t.demo.clock }] },
  { game: 'sprong', pace: 0.6, seconds: 17, hero: { shape: 'panda', color: 'bosbes', eyes: 'rond', hat: 'strik' },
    cues: [{ at: 0, text: t.demo.pads }, { at: 5.5, text: t.demo.hero }, { at: 11, text: t.demo.many }] },
  { game: 'hap', pace: 0.8, seconds: 19, hero: { shape: 'beer', color: 'munt', eyes: 'blij', mouth: 'tong' },
    cues: [{ at: 0, text: t.demo.eat }, { at: 5, text: t.demo.private }, { at: '.ready.show', text: t.demo.power }] },
  { game: 'boss', pace: 0.7, seconds: 18, hero: { shape: 'vos', color: 'sinaas', eyes: 'stoer', hat: 'detective' },
    cues: [{ at: 0, text: t.demo.boss }, { at: 6, text: t.demo.story }, { at: 12, text: t.demo.clues }] },
];
