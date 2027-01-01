import { chooseTarget, suggested, TypedWord } from '../core/typing';
import { jolt } from './fx';
import type { GameApi } from './types';

export interface Option { word: TypedWord; el: Element; update(pos: number): void }

/**
 * After one letter you may still change your mind: a key that starts another option takes that one instead.
 * Otherwise a word that was chosen by accident would turn everything that follows into mistakes. A key next to the
 * right one is a slip of the finger, so that stays a mistake.
 */
export function changeMind<T extends Option>(items: T[], ch: string): T | undefined {
  const started = items.find((o) => o.word.pos > 0);
  const other = started?.word.pos === 1 && !near(ch, started.word.next) ? items.find((o) => o !== started && o.word.text[0]!.toLowerCase() === ch) : undefined;
  if (!other) return undefined;
  started!.word.pos = 0;
  started!.update(0);
  return other;
}

/**
 * In sentences, a space too many or a forgotten one is no mistake. True when the key was such a space, so that the
 * game only gives a nudge. A space instead of a comma or full stop is remembered, so that its help comes back.
 */
export function nudged(api: GameApi, word: TypedWord | undefined, ch: string): boolean {
  if ((word?.next === ' ') === (ch === ' ')) return false;
  if (ch === ' ' && word && /[.,]/.test(word.next)) api.forgot(word.next);
  return true;
}

/** Several words on screen; the first letter picks one. The first in the list is suggested. */
export class Choices<T extends Option> {
  items: T[] = [];
  /** Choosing is the game: only shows where all the first letters are, and a wrong first letter is no mistake. */
  secret = false;
  /** How often the player changed their mind, for the play data. */
  switches = 0;
  constructor(private readonly api: GameApi) {}

  set(items: T[]): void {
    this.items = items;
    this.refresh();
  }

  refresh(): void {
    const now = this.items.find((o) => o.word.pos > 0) ?? (this.secret ? undefined : this.items[0]);
    this.items.forEach((o) => o.el.classList.toggle('now', o === now));
    if (now || !this.items.length) this.api.expect(now?.word.next ?? '');
    else this.api.offer(this.items.map((o) => o.word.next).join(''));
  }

  /** Handles a letter. `done`: this option was completed; `missed`: a wrong key; `lost`: a key that starts nothing, while choosing. */
  key(ch: string): { done?: T; missed?: boolean; lost?: boolean; hit?: T } {
    if (!this.items.length) return {};
    let target = chooseTarget(this.items, ch);
    if (!target && (target = changeMind(this.items, ch))) this.switches++;
    if (!target) {
      if (this.secret && !this.items.some((o) => o.word.pos > 0)) return { lost: true };
      this.api.miss(suggested(this.items)!.word.next, ch);
      return { missed: true };
    }
    if (!this.api.shift(target.word.next)) { jolt(target.el, 'pulse-once'); this.refresh(); return {}; }
    target.word.type(ch);
    target.update(target.word.pos);
    this.api.hit(ch);
    if (target.word.done) return { done: target, hit: target };
    this.refresh();
    return { hit: target };
  }
}

const ROWS_NEAR = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm,.'];
/** Keys side by side: mixing those up would silently start the other word. */
export const near = (x: string, y: string, a = x.toLowerCase(), b = y.toLowerCase()) => ROWS_NEAR.some((r) => r.includes(a) && r.includes(b) && Math.abs(r.indexOf(a) - r.indexOf(b)) <= 1);

/** After one letter of one word, the first letter of the other would look like a slip, so changing your mind would not work. */
export const clash = (a: string, b: string) => [[a, b], [b, a]].some(([x, y]) => !!x![1] && near(x![1], y![0]!));

/** A word that can be told apart from all of `taken` while typing: neither is the beginning of the other. */
export function freshWord(api: GameApi, taken: string[]): string | undefined {
  for (let tries = 0; tries < 300; tries++) {
    const w = api.nextWord();
    if (!taken.some((o) => o && (o.startsWith(w) || w.startsWith(o)))) return w;
  }
  return undefined;
}

/** `count` words that start with different letters, as far as the word list allows. */
export function differentWords(api: GameApi, count: number, taken: string[] = [], next = api.nextWord): TypedWord[] {
  const words: string[] = [];
  for (let tries = 0; words.length < count; tries++) {
    const w = next();
    const others = [...taken, ...words];
    if (others.includes(w) && tries < 80) continue;
    if (others.some((o) => near(o[0]!, w[0]!)) && tries < 25) continue;
    if (others.some((o) => clash(o, w)) && tries < 20) continue;
    if (others.some((o) => o[0]!.toLowerCase() === w[0]!.toLowerCase()) && tries < 60) continue;
    words.push(w);
  }
  return words.map((w) => new TypedWord(w));
}
