import type { Profile } from './profile';

/** Decides when it is time to move. Counts typing time only. */
const BIG = 5 * 60;
const MINI = 2.5 * 60;
/** After this many skipped minis in a row there are none until the next big break: a break is no toll gate. */
const SKIPS = 2;
/** After this many big breaks in a day, suggest stopping. */
export const ENOUGH_BREAKS = 3;

let sinceBig = 0;
let sinceAny = 0;
let skips = 0;

export const session = {
  practised(time: number): void { sinceBig += time; sinceAny += time; },
  /** `mini`: whether a small break fits at this moment; otherwise it waits for the next one. */
  due(mini: boolean): 'big' | 'mini' | undefined {
    if (sinceBig >= BIG) return 'big';
    return mini && sinceAny >= MINI && skips < SKIPS ? 'mini' : undefined;
  },
  startMini(): void { sinceAny = 0; },
  endMini(skipped: boolean): void { skips = skipped ? skips + 1 : 0; },
  /** Returns how many big breaks there have been today, skipped ones included. */
  startBreak(p: Profile, today: string): number {
    sinceBig = sinceAny = skips = 0;
    p.breaksToday = [today, p.breaksToday[0] === today ? p.breaksToday[1] + 1 : 1];
    return p.breaksToday[1];
  },
};
