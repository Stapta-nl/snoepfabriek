export interface Streak {
  current: number;
  best: number;
  /** Spare sweets: each saves the streak on one missed day. */
  spare: number;
  playedToday: boolean;
  /** Spare sweets used since the previous day played. */
  saved: number;
}

/** Enough to survive a weekend, every weekend. */
const EARN_EVERY = 2;
const MAX_SPARE = 2;

export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

/** Whole days since 1970; days are calendar days, so summer time does not matter. */
export function dayNumber(key: string): number {
  const [y, m, d] = key.split('-').map(Number);
  return Date.UTC(y ?? NaN, (m ?? NaN) - 1, d ?? NaN) / 86_400_000;
}

/** Works the streak out from the days played, so nothing extra has to be saved. */
export function streakOf(days: string[], today: string): Streak {
  const now = dayNumber(today);
  const played = [...new Set(days.map(dayNumber))].filter((d) => d <= now).sort((a, b) => a - b);
  let current = 0, best = 0, spare = MAX_SPARE, saved = 0, last: number | undefined;
  for (const day of played) {
    const missed = last === undefined ? 0 : day - last - 1;
    if (missed > spare) { current = 0; spare = MAX_SPARE; saved = 0; } else { spare -= missed; saved = missed; }
    current++;
    if (current % EARN_EVERY === 0) spare = Math.min(MAX_SPARE, spare + 1);
    best = Math.max(best, current);
    last = day;
  }
  const missed = last === undefined ? 0 : Math.max(0, now - last - 1);
  if (missed > spare) { current = 0; spare = MAX_SPARE; saved = 0; } else if (missed) { spare -= missed; saved = missed; }
  return { current, best, spare, playedToday: last === now, saved };
}
