import type { Animal } from '../content/animals';

const st = 'stroke="#2a1430" stroke-width="4" stroke-linejoin="round"';
const eye = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="5" fill="#2a1430"/><circle cx="${x + 1.5}" cy="${y - 2}" r="1.8" fill="#fff"/>`;
const legs = (list: number[], y: number, len: number, color: string) => list.map((x) => `<path d="M${x} ${y}V${y + len}h9" fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round"/>`).join('');
const bird = (color: string, neck: string, leg: number, beak: string, x = 26, y = -26) =>
  legs([-12, 8], 28, leg, '#ff8a3d') + `<path d="M-52-2Q-30-22 0-14Q34-10 30 14Q24 36-10 34Q-42 32-52-2Z" fill="${color}" ${st}/><path d="${neck}" fill="none" stroke="#2a1430" stroke-width="22" stroke-linecap="round"/><path d="${neck}" fill="none" stroke="${color}" stroke-width="14" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="15" fill="${color}" ${st}/>${beak}${eye(x + 3, y - 3)}<path d="M-30 4Q-10 20 10 6" fill="none" ${st}/>`;

const DRAWINGS: Record<Animal, string> = {
  egel: legs([-22, 18], 34, 12, '#8a5230') + `<path d="M-50 36L-56 14L-44 10L-46-10L-30-10L-24-30L-10-22L4-36L12-20L28-22L26-4Q56 8 58 26Q50 38 30 38Z" fill="#8a5230" ${st}/><path d="M20 38Q12 8 28-2Q56 8 60 26Q50 38 20 38Z" fill="#ffd9a8" ${st}/><circle cx="60" cy="25" r="5" fill="#2a1430"/>${eye(38, 14)}`,
  slak: `<path d="M-50 42Q-46 24-20 26H20Q28 6 34 0Q54-2 50 18Q48 42 26 42Z" fill="#ffd23f" ${st}/><path d="M36 0V-22M48 2L56-18" stroke="#2a1430" stroke-width="4"/><circle cx="36" cy="-24" r="5" fill="#2a1430"/><circle cx="57" cy="-20" r="5" fill="#2a1430"/><circle cx="-10" cy="4" r="30" fill="#ff8fb3" ${st}/><path d="M-10 4a8 8 0 1 1 9 8a18 18 0 1 1 8-24" fill="none" ${st}/>`,
  slang: `<path d="M-52 34Q-30 8-8 32T34 24Q44 4 30-10" fill="none" stroke="#2a1430" stroke-width="28" stroke-linecap="round"/><path d="M-52 34Q-30 8-8 32T34 24Q44 4 30-10" fill="none" stroke="#5cc26a" stroke-width="20" stroke-linecap="round"/><ellipse cx="30" cy="-16" rx="21" ry="16" fill="#5cc26a" ${st}/><path d="M50-12H64L70-17M64-12L70-7" stroke="#ff4f79" stroke-width="4" fill="none"/>${eye(34, -20)}`,
  hagedis: legs([-18, 14], 24, 18, '#3f9a55') + `<path d="M-64 34Q-44 6-14 6H22Q30-10 48-8Q64-2 58 12Q50 24 30 24Q-10 32-32 26Q-50 26-64 34Z" fill="#7ed957" ${st}/><path d="M-20 8L-14-2L-6 7L2-3L10 6" fill="#ffd23f" ${st}/>${eye(46, 1)}`,
  kikker: `<path d="M-44 40Q-58 20-34 16M44 40Q58 20 34 16" fill="#45b36b" ${st}/><path d="M-38 12Q-34-18 0-18Q34-18 38 12Q38 42 0 42Q-38 42-38 12Z" fill="#45b36b" ${st}/><circle cx="-18" cy="-20" r="13" fill="#45b36b" ${st}/><circle cx="18" cy="-20" r="13" fill="#45b36b" ${st}/>${eye(-18, -20)}${eye(18, -20)}<path d="M-18 10Q0 24 18 10" fill="none" ${st}/>`,
  eend: bird('#b9774a', 'M16 4L26-18', 16, '<path d="M38-26L58-20L38-14Z" fill="#ff8a3d" stroke="#2a1430" stroke-width="3"/>', 26, -22),
  gans: bird('#ffffff', 'M18 4Q14-24 26-44', 20, '<path d="M38-52L58-45L38-38Z" fill="#ff8a3d" stroke="#2a1430" stroke-width="3"/>', 26, -46),
  reiger: `<g transform="translate(0 -16)">${bird('#9fb4c8', 'M18 4Q-2-22 24-46', 44, '<path d="M37-52L78-43L37-38Z" fill="#ffd23f" stroke="#2a1430" stroke-width="3"/><path d="M14-56L-10-62" stroke="#2a1430" stroke-width="5" stroke-linecap="round"/>', 26, -46)}</g>`,
};

/** Marsh animals, centred on 0,0 and about 110 units wide. */
export const animalMarkup = (a: Animal) => DRAWINGS[a];
