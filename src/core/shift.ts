import { isCapital, LEFT, RIGHT, shiftFor } from './typing';

/** How a key was pressed. `side`: which Shift, if that is known; a tap or a sticky key does not tell. */
export interface Press { shift: boolean; side?: string; caps: boolean }
export const PLAIN: Press = { shift: false, caps: false };

/** What to say: `again` after forgetting Shift twice, `held` when it stays down, `side` for the other Shift. */
export type ShiftTip = 'again' | 'held' | 'side' | 'caps';
export interface Verdict { /** The letter counts. */ go: boolean; tip?: ShiftTip; /** Shift was forgotten: light it up. */ help?: string }

/**
 * Decides whether Shift was right for a letter that is right itself. Shift is a skill of its own: what goes wrong with it
 * is never a typing mistake. `note` gets one try per capital, for knowing that Shift.
 */
export class ShiftJudge {
  /** Small letters in a row with Shift still down. */
  private late = 0;
  /** Tries without Shift for the capital that is waited for. */
  private forgotten = 0;
  private told = false;
  constructor(private readonly note: (side: string, right: boolean) => void) {}

  check(wanted: string, press: Press): Verdict {
    if (isCapital(wanted)) return this.capital(shiftFor(wanted), press);
    // A mark may be typed with Shift still down, with a word about letting go.
    if (/^[,.]$/.test(wanted) && press.shift && press.side) return { go: true, tip: 'held' };
    if (!/^[a-z]$/.test(wanted)) return { go: true };
    if (press.shift) return this.late++ ? { go: false, tip: 'held' } : { go: true };
    this.late = 0;
    return press.caps ? { go: true, tip: 'caps' } : { go: true };
  }

  private capital(side: string, press: Press): Verdict {
    if (!press.shift) {
      if (press.caps) return { go: false, tip: 'caps', help: side };
      if (!this.forgotten++) this.note(side, false);
      return { go: false, help: side, ...(this.forgotten > 1 && { tip: 'again' }) };
    }
    const first = !this.forgotten;
    this.forgotten = this.late = 0;
    const other = press.side === (side === LEFT ? RIGHT : LEFT);
    if (first && press.side) this.note(side, !other);
    if (!other || this.told) return { go: true };
    this.told = true;
    return { go: true, tip: 'side' };
  }
}
