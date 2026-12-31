import { chooseTarget, suggested, TypedWord } from '../core/typing';
import type { GameApi } from './types';

export interface Option { word: TypedWord; el: Element; update(pos: number): void }

/** Several words on screen; the first letter picks one. The first in the list is suggested. */
export class Choices<T extends Option> {
  items: T[] = [];
  constructor(private readonly api: GameApi) {}

  set(items: T[]): void {
    this.items = items;
    this.refresh();
  }

  refresh(): void {
    const now = suggested(this.items);
    this.items.forEach((o) => o.el.classList.toggle('now', o === now));
    this.api.expect(now?.word.next ?? '');
  }

  /** Handles a letter. `done`: this option was completed; `missed`: a wrong key. */
  key(ch: string): { done?: T; missed?: boolean; hit?: T } {
    if (!this.items.length) return {};
    const target = chooseTarget(this.items, ch);
    if (!target) {
      this.api.miss(suggested(this.items)!.word.next, ch);
      return { missed: true };
    }
    target.word.type(ch);
    target.update(target.word.pos);
    this.api.hit(ch);
    if (target.word.done) return { done: target, hit: target };
    this.refresh();
    return { hit: target };
  }
}

const ROWS_NEAR = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
/** Keys side by side: mixing those up would silently start the other word. */
export const near = (a: string, b: string) => ROWS_NEAR.some((r) => r.includes(a) && r.includes(b) && Math.abs(r.indexOf(a) - r.indexOf(b)) <= 1);

/** A word that can be told apart from all of `taken` while typing: neither is the beginning of the other. */
export function freshWord(api: GameApi, taken: string[]): string | undefined {
  for (let tries = 0; tries < 300; tries++) {
    const w = api.nextWord();
    if (!taken.some((o) => o && (o.startsWith(w) || w.startsWith(o)))) return w;
  }
  return undefined;
}

/** `count` words that start with different letters, as far as the word list allows. */
export function differentWords(api: GameApi, count: number, taken: string[] = []): TypedWord[] {
  const words: string[] = [];
  for (let tries = 0; words.length < count; tries++) {
    const w = api.nextWord();
    const others = [...taken, ...words];
    if (others.includes(w) && tries < 80) continue;
    if (others.some((o) => near(o[0]!, w[0]!)) && tries < 25) continue;
    if (others.some((o) => o[0] === w[0]) && tries < 60) continue;
    words.push(w);
  }
  return words.map((w) => new TypedWord(w));
}
