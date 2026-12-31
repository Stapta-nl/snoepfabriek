import { CHARACTER_OPTIONS, FIRST_OPTIONS, PART_LEVELS, type Character } from '../content/character';
import { t } from '../content/nl';
import { ACHIEVEMENTS, type Achievement } from './achievements';
import { levelOf } from './level';
import type { Profile } from './profile';

export type PartKind = keyof Character;
export interface Part { kind: PartKind; option: string }
/** What opens a part: a snoepniveau or a prize. */
export type Lock = { level: number } | { prize: Achievement };
type Owner = Pick<Profile, 'character' | 'achievements' | 'sweets' | 'seen'>;

export const partId = ({ kind, option }: Part) => `${kind}-${option}`;
/** What the player calls a part. */
export const partName = ({ kind, option }: Part) => t.partNames[kind]?.[option] ?? option;
export const PARTS: Part[] = (Object.keys(CHARACTER_OPTIONS) as PartKind[]).flatMap((kind) => CHARACTER_OPTIONS[kind].map((option) => ({ kind, option })));

/** The part a prize opens, if any. */
export const partOf = (a: Achievement) => PARTS.find(({ kind, option }) => (a as Partial<Character>)[kind] === option);

/** Why a part is still closed, or undefined when it is open. What was once open, or is worn, never closes again. */
export function lockOf(part: Part, p?: Owner): Lock | undefined {
  if (p && (p.seen.includes(partId(part)) || p.character[part.kind] === part.option)) return undefined;
  const level = PART_LEVELS[part.kind]?.[part.option];
  if (level) return levelOf(p?.sweets ?? 0).level < level ? { level } : undefined;
  const prize = ACHIEVEMENTS.find((a) => (a as Partial<Character>)[part.kind] === part.option);
  return prize && !p?.achievements.includes(prize.id) ? { prize } : undefined;
}

export const openParts = (p?: Owner) => PARTS.filter((part) => !lockOf(part, p));
/** Open parts this player has not seen in the editor yet: just earned, or added to the game since. */
export const newParts = (p: Owner) => openParts(p).filter((part) => !p.seen.includes(partId(part)));
export function markSeen(p: Owner): void { p.seen = [...new Set([...p.seen, ...openParts(p).map(partId)])]; }

/** `seen` from untrusted data. Older saves lack it: those players know what they could pick back then. */
export function parseSeen(raw: unknown, p: Omit<Owner, 'seen'>): string[] {
  if (Array.isArray(raw)) { const known = PARTS.map(partId); return [...new Set<string>(raw)].filter((id) => known.includes(id)); }
  return openParts({ ...p, seen: [] }).filter(({ kind, option }) => FIRST_OPTIONS[kind]?.includes(option)).map(partId);
}
