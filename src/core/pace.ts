export const PACE_START = 0.6;
export const PACE_MIN = 0.35;
export const PACE_MAX = 3;

/** Letters per second that the mini games expect at pace 1. */
const LETTERS_PER_SECOND = 1.25;
const WINDOW = 20;

/**
 * Keeps a game just within reach. It speeds up while typing is accurate, quicker when the
 * player is clearly faster than the game, and eases off after mistakes and lost hearts.
 */
export class Pacer {
  private recent: boolean[] = [];
  private gaps: number[] = [];

  /** `careful`: never speed up, for rooms where letters are still brand new. */
  constructor(public pace: number, private readonly auto: boolean, private readonly careful = false) {}

  private get accuracy(): number {
    return this.recent.length ? this.recent.filter(Boolean).length / this.recent.length : 1;
  }

  private change(factor: number): void {
    if (this.auto) this.pace = Math.min(PACE_MAX, Math.max(PACE_MIN, this.pace * factor));
  }

  private note(good: boolean): void {
    this.recent = [...this.recent, good].slice(-WINDOW);
  }

  /** `gap`: seconds since the previous key press. */
  hit(gap: number): void {
    this.note(true);
    // Long gaps are a child looking away, not a slow typist.
    if (gap < 5) this.gaps = [...this.gaps, gap].slice(-WINDOW);
    if (this.careful || this.accuracy < 0.93) return;
    // Lower than the median, because a gap can also be waiting for something to type.
    const quick = [...this.gaps].sort((a, b) => a - b)[Math.floor(this.gaps.length * 0.4)]!;
    const ahead = this.gaps.length >= 5 && 1 / quick > this.pace * LETTERS_PER_SECOND;
    this.change(ahead ? 1.025 : 1.004);
  }

  miss(): void {
    this.note(false);
    if (this.accuracy < 0.88) this.change(0.98);
  }

  /** A heart lost: ease off straight away. */
  struggle(): void { this.change(0.85); }
}
