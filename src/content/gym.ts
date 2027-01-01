import type { Poses } from '../ui/hands';

/** One small exercise between two games, sitting down. */
export interface Exercise {
  /** Kept in saved players, so never rename it. */
  id: string;
  text: string;
  seconds: number;
  /** What the two big hands do, one after the other; without it the hero shows the exercise, animated in style.css. */
  poses?: Poses[];
  /** Seconds for each pose. Children copy the speed, so keep it slow. */
  step?: number;
  /** Spekkie says this afterwards: a tangle is part of the fun. */
  joke?: string;
}

const touch = (thumb: 0 | 1 | 2 | 3) => {
  const e: [number, number, number, number] = [1, 1, 1, 1];
  e[thumb] = [0.5, 0.42, 0.36, 0.3][thumb]!;
  return { e, thumb, spread: 0.3 };
};
const [index, middle, ring, little] = [touch(0), touch(1), touch(2), touch(3)];
const OPEN = { spread: 0.5 }, STAR = { spread: 1.3 }, FIST = { e: 0.1, thumb: 'in' } as const;
/** Fingers towards each other, thumbs up. */
const FACING = { rot: 90, y: 20 };
const thumbs = [0, 1, 2, 3].map((i) => {
  const at = (turn: number): [number, number] => [-92 - 18 * Math.cos(turn), 34 + 22 * Math.sin(turn)];
  const hold = { ...FACING, e: 0.25, x: 92 };
  return [{ ...hold, thumb: at((i * Math.PI) / 2) }, { ...hold, thumb: at((i * Math.PI) / 2 + Math.PI) }] as [object, object];
});

/** In turns from these lists: fingers, wrists and arms, fingers, eyes. */
export const GYM: Record<'fingers' | 'wrists' | 'eyes', Exercise[]> = {
  fingers: [
    { id: 'kiss', text: 'Je duim geeft elke vinger een kusje. Heen en terug!', seconds: 15, step: 1.5, poses: [index, middle, ring, little, ring, middle] },
    { id: 'fan', text: 'Vingers wijd, als de staart van een pauw! En weer dicht.', seconds: 12, step: 1.5, poses: [STAR, { spread: 0 }] },
    { id: 'bunny', text: 'Twee vingers omhoog: een konijn! Laat de oren zachtjes wiebelen.', seconds: 12, step: 0.8,
      poses: [{ e: [1, 1, 0.1, 0.1], thumb: 2, spread: 0.9 }, { e: [0.75, 1, 0.1, 0.1], thumb: 2, spread: 0.9 }, { e: [1, 1, 0.1, 0.1], thumb: 2, spread: 0.9 }, { e: [1, 0.75, 0.1, 0.1], thumb: 2, spread: 0.9 }] },
    { id: 'wave', text: 'Rol je vingers één voor één dicht, als een golf. En weer open.', seconds: 16, step: 0.5,
      poses: [OPEN, { e: [1, 1, 1, 0.2] }, { e: [1, 1, 0.2, 0.15] }, { e: [1, 0.2, 0.15, 0.1] }, { e: 0.1 }, { e: [1, 0.2, 0.15, 0.1] }, { e: [1, 1, 0.2, 0.15] }, { e: [1, 1, 1, 0.2] }] },
    { id: 'bloom', text: 'Maak een losse vuist. Laat hem langzaam opengaan, als een bloem.', seconds: 15, step: 1.25, poses: [FIST, { e: 0.4, spread: 0.4 }, { e: 0.75, spread: 0.8 }, STAR] },
    { id: 'swap', text: 'Eén hand is een losse vuist, de andere een ster. Wissel!', seconds: 16, step: 2, poses: [[FIST, STAR], [STAR, FIST]], joke: 'Oeps, ik had twee sterren!' },
    { id: 'count', text: 'Tel met je vingers tot vijf. Begin met je duim!', seconds: 12, step: 1,
      poses: [FIST, { e: 0.1 }, { e: [1, 0.1, 0.1, 0.1] }, { e: [1, 1, 0.1, 0.1] }, { e: [1, 1, 1, 0.1] }, OPEN] },
    { id: 'claws', text: 'Maak kattenpootjes: buig alleen je vingertoppen. En weer recht.', seconds: 12, step: 1.5, poses: [{ e: 0.55, spread: 0.8, thumb: [-84, 24] }, { spread: 0.8 }] },
    { id: 'croc', text: 'Je hand is een krokodil. Bek open... en zachtjes dicht!', seconds: 12.5, step: 1.25,
      poses: [{ ...FACING, x: -80, spread: 0, thumb: [-112, -14] }, { ...FACING, x: -80, spread: 0, thumb: [-62, -44] }] },
    { id: 'hide', text: 'Je duim verstopt zich bij je pink. En springt weer tevoorschijn!', seconds: 12, step: 1.5, poses: [{ thumb: [30, 26], spread: 0.3 }, OPEN] },
    { id: 'thumbs', text: 'Draai rondjes met je duimen. En nu de andere kant op!', seconds: 12, step: 0.375,
      poses: [...Array.from({ length: 16 }, (_, i) => thumbs[i % 4]!), ...Array.from({ length: 16 }, (_, i) => thumbs[3 - (i % 4)]!)] },
    { id: 'spider', text: 'Vingertoppen tegen elkaar. De spin doet zachte kniebuigingen!', seconds: 12, step: 1.5, poses: [{ ...FACING, x: 10, e: [1.16, 0.89, 1, 1.57], spread: 0, thumb: [-76, -96] }, { ...FACING, x: 52, e: [0.79, 0.58, 0.66, 1.1], spread: 0, thumb: [-84, -68] }] },
    { id: 'twins', text: 'Kusjes! Links vanaf je wijsvinger, rechts vanaf je pink. In de war? Mag!', seconds: 20, step: 2,
      poses: [[index, little], [middle, ring], [ring, middle], [little, index], [ring, middle], [middle, ring]], joke: 'Oeps, mijn pootjes zitten in de knoop!' },
  ],
  wrists: [
    { id: 'pancake', text: 'Draai je handen om, als pannenkoeken!', seconds: 12, step: 1.5, poses: [{ spread: 0.6 }, { spread: 0.6, turn: -1 }] },
    { id: 'wrists', text: 'Draai kleine, langzame rondjes met losse handen.', seconds: 12, step: 0.75,
      poses: [{ rot: -16, e: 0.8 }, { y: -18, e: 0.8 }, { rot: 16, e: 0.8 }, { y: 18, e: 0.75 }] },
    { id: 'hang', text: 'Laat je armen naast je stoel hangen, als slappe drop.', seconds: 12 },
  ],
  eyes: [
    { id: 'binoculars', text: 'Maak een verrekijker van je handen. Wat zie je heel ver weg?', seconds: 20 },
    { id: 'blink', text: 'Knipper langzaam met je ogen, als een slaperige uil.', seconds: 10 },
  ],
};
/** The exercise that needs some practice first. */
export const TRICKY = 'twins';
