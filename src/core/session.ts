import type { Profile } from './profile';

/** Decides when it is time to move. Counts typing time only, and starts again after a break. */
const SECONDS = 6 * 60;
const ROUNDS = 4;
const ROUNDS_MIN_SECONDS = 4 * 60;
/** After this many breaks in a day, suggest stopping. */
export const ENOUGH_BREAKS = 3;

let rounds = 0;
let seconds = 0;

export const session = {
  practised(time: number): void { seconds += time; },
  played(time: number): void { rounds++; seconds += time; },
  get breakDue(): boolean { return seconds >= SECONDS || (rounds >= ROUNDS && seconds >= ROUNDS_MIN_SECONDS); },
  /** Returns how many breaks there have been today, skipped ones included. */
  startBreak(p: Profile, today: string): number {
    rounds = 0;
    seconds = 0;
    p.breaksToday = [today, p.breaksToday[0] === today ? p.breaksToday[1] + 1 : 1];
    return p.breaksToday[1];
  },
};
