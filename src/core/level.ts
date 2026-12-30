/** Sweets only go up, so the level keeps rising when skill stands still. Level 2 takes 100 sweets, and each next level takes 100 more than the one before. */
export function levelOf(sweets: number): { level: number; into: number; size: number } {
  let level = 1, left = sweets;
  while (left >= level * 100) left -= level++ * 100;
  return { level, into: left, size: level * 100 };
}
