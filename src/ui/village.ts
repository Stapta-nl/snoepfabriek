import { DEFAULT_CHARACTER } from '../content/character';
import type { BuildId, CustomerId } from '../content/village';
import { animalMarkup } from './animals';
import { heroMarkup, MOL } from './character';
import { markup, s } from './dom';

/** Drawings of the village of the Bezorgronde. Everything that is built stands on 0,0, about 130 wide and high. */

const INK = '#2a1430', st = `stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
const PINK = '#ff4f79', LEMON = '#ffd23f', MINT = '#35d6b5', BLUE = '#4aa8ff', LILAC = '#a77bff', ORANGE = '#ff8a3d', CREAM = '#fff6dc', WOOD = '#b9774a', DARK_WOOD = '#8a5230', GREEN = '#5cc26a';
const path = (d: string, fill = 'none', extra = '') => `<path d="${d}" fill="${fill}" ${st} ${extra}/>`;
const dot = (x: number, y: number, r: number, fill: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${st}/>`;
/** A line with an ink edge. */
const tube = (d: string, color: string, width = 9) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${width + 8}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const water = (w: number) => `<ellipse cy="-6" rx="${w}" ry="15" fill="${BLUE}" ${st}/><path d="M${-w * 0.5}-8q9-7 18 0M${w * 0.1}-3q9-7 18 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`;
const flower = (x: number, y: number, color: string) => `<path d="M${x} 0V${y}" stroke="#2f8a47" stroke-width="5"/>` + dot(x, y, 10, color) + `<circle cx="${x}" cy="${y}" r="4" fill="${LEMON}"/>`;

const BUILDS: Record<BuildId, string> = {
  brug: water(64) + tube('M-60-14Q0-72 60-14', WOOD, 13) + [-40, -14, 14, 40].map((x) => path(`M${x} ${-38 - (40 - Math.abs(x)) * 0.35}v-26`, 'none')).join('') + tube('M-60-46Q0-104 60-46', PINK, 5),
  vlot: water(64) + path('M-46-26H46V-10H-46Z', WOOD) + path('M-22-26V-10M0-26V-10M22-26V-10') + path('M0-26V-118') + path('M4-114L46-50H4Z', LEMON),
  kabelbaan: path('M-54 0V-116M54 0V-90') + tube('M-60-112L60-86', '#8fa7ab', 2) + path('M0-98V-74') + path('M-24-74H24L18-36H-18Z', PINK) + path('M-14-66H14V-52H-14Z', '#c9f2ff'),
  podium: path('M-62-22H62V0H-62Z', WOOD) + path('M-58-22V-116H58V-22', '#3b2a6b') + path('M-58-116H58V-100Q44-84 29-100Q14-84 0-100Q-14-84-29-100Q-44-84-58-100Z', PINK) + path('M0-22V-58') + dot(0, -64, 9, '#8fa7ab') + [-44, -22, 0, 22, 44].map((x) => `<circle cx="${x}" cy="-11" r="4" fill="${LEMON}"/>`).join(''),
  toeter: path('M-34 0L-20-40H6L20 0Z', WOOD) + path('M-44-62L20-116Q44-76 32-22L-38-44Z', ORANGE) + `<ellipse cx="27" cy="-70" rx="15" ry="48" transform="rotate(-8 27 -70)" fill="#8a3a10" ${st}/>` + dot(-46, -53, 10, LEMON),
  tribune: path('M-60 0V-28H-20V-56H20V-84H60V0Z', LILAC) + path('M-60-28H-20V0M-20-56H20V0M20-84H60') + dot(-40, -40, 12, LEMON) + dot(0, -68, 12, MINT) + dot(40, -96, 12, PINK) + `<path d="M-45-41h1M-36-41h1M-5-69h1M4-69h1M35-97h1M44-97h1" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,
  glijbaan: water(64) + path('M-46 0V-104M-22 0V-104M-46-26H-22M-46-52H-22M-46-78H-22') + tube('M-26-100Q-2-96 8-54T58-20', PINK, 15) + path('M-50-104H-18', 'none'),
  bootje: water(64) + path('M-50-38H50Q42-8 20-8H-20Q-42-8-50-38Z', PINK) + path('M0-38V-112') + path('M6-108Q46-84 42-48H6Z', CREAM) + path('M-6-100L-36-48H-6Z', LEMON),
  trapje: water(64) + path('M-60 0V-72H-32V-54H-6V-36H20V-18H44V0Z', WOOD) + path('M-32-54H-60M-6-36H-60M20-18H-60') + tube('M-54-104L42-44', MINT, 4) + path('M-50-98V-72M40-42V-18'),
  bladerdak: path('M-48 0V-60H48V0Z', CREAM) + path('M-14 0V-36Q0-50 14-36V0Z', WOOD) + [[-44, -58], [-15, -58], [15, -58], [44, -58], [-29, -78], [0, -78], [29, -78], [-14, -98], [14, -98], [0, -114]].map(([x, y], i) => path(`M${x!} ${y! + 15}Q${x! - 24} ${y!} ${x!} ${y! - 17}Q${x! + 24} ${y!} ${x!} ${y! + 15}Z`, i % 3 ? GREEN : '#8fd14f')).join(''),
  paraplu: path('M0-96V-12Q0 2 13-2Q20-5 18-14') + path('M-64-58Q-58-120 0-122Q58-120 64-58Q48-72 32-58Q16-72 0-58Q-16-72-32-58Q-48-72-64-58Z', BLUE) + path('M-32-58Q-30-100 0-122Q30-100 32-58') + path('M0-122v-8'),
  paddenstoel: path('M-32 0Q-22-34-30-62H30Q22-34 32 0Z', CREAM) + path('M-66-52Q-62-122 0-124Q62-122 66-52Q0-34-66-52Z', PINK) + [[-34, -76, 10], [2, -96, 12], [36, -74, 9], [0, -62, 7]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/>`).join('') + path('M-12 0V-22Q0-36 12-22V0Z', WOOD),
  skateboard: path('M-62-40Q-54-24-40-24H40Q54-24 62-40', 'none') + tube('M-58-34Q-50-22-38-22H38Q50-22 58-34', MINT, 7) + dot(-28, -9, 9, LEMON) + dot(28, -9, 9, LEMON) + path('M-46-54H-66M-40-68H-70', 'none'),
  raket: path('M-20-34L-42-4L-18-12M20-34L42-4L18-12', ORANGE) + path('M0-128Q34-92 20-14H-20Q-34-92 0-128Z', CREAM) + path('M0-128Q17-110 22-88H-22Q-17-110 0-128Z', PINK) + dot(0, -62, 11, BLUE) + `<path d="M-10-12Q0 16 10-12Z" fill="${LEMON}"/>`,
  treintje: path('M-62-44H-18V-12H-62Z', BLUE) + path('M-12-40H34V-12H-12Z', PINK) + path('M34-78H62V-12H34Z', PINK) + path('M40-68H56V-50H40Z', '#c9f2ff') + path('M-4-40V-60H10V-40Z', LILAC) + [-50, -30, 2, 26, 50].map((x) => dot(x, -9, 9, LEMON)).join('') + `<circle cx="6" cy="-78" r="9" fill="#fff" opacity=".8"/><circle cx="-8" cy="-96" r="13" fill="#fff" opacity=".6"/>`,
  sjaal: path('M-50 0V-108M50 0V-108M-56-104H56') + tube('M-36-104V-44Q-36-22-18-22T0-44V-64Q0-82 18-82T36-64V-10', PINK, 14) + `<path d="M-43-84h14M-43-62h14M-7-54h14M29-56h14M29-34h14" stroke="${LEMON}" stroke-width="7"/><path d="M29-8V4M36-8V6M43-8V4" ${st} fill="none"/>`,
  kampvuur: `<g class="bulb">${path('M0-102Q36-62 30-36Q26-12 0-12Q-26-12-30-36Q-32-56-16-68Q-12-54-6-56Q-12-80 0-102Z', ORANGE)}<path d="M0-58Q18-38 12-24Q0-14-12-24Q-16-38 0-58Z" fill="${LEMON}"/></g>` + tube('M-40-4L40-18M-40-18L40-4', WOOD, 9),
  bad: path('M-60-54H60Q58-10 32-10H-32Q-58-10-60-54Z', CREAM) + path('M-36-8V0M36-8V0') + [[-40, 14], [-18, 18], [8, 15], [32, 17], [50, 10], [-4, 12]].map(([x, r]) => `<circle cx="${x}" cy="-60" r="${r}" fill="#fff" stroke="#b9d3ea" stroke-width="4"/>`).join('') + path('M46-54V-96Q46-106 34-104') + `<path d="M-30-88q8-8 0-18M0-90q8-8 0-18" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  spiegel: path('M-34 0L-14-24M34 0L14-24') + `<ellipse cy="-68" rx="42" ry="52" fill="${LEMON}" ${st}/><ellipse cy="-68" rx="30" ry="40" fill="#c9f2ff" ${st}/><path d="M-14-58L8-90M-4-48L16-76" stroke="#fff" stroke-width="7" stroke-linecap="round"/>`,
  zonnelamp: path('M-24 0H24M0 0V-58') + [0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path d="M0-42V-52" transform="translate(0 -84) rotate(${a})" stroke="${LEMON}" stroke-width="8" stroke-linecap="round"/>`).join('') + `<g class="bulb">${dot(0, -84, 32, LEMON)}</g><path d="M-10-86h1M10-86h1" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>` + path('M-10-74Q0-66 10-74'),
  toren: path('M-26 0L-18-84H18L26 0Z', CREAM) + path('M-38-84H38V-100H-38Z', WOOD) + path('M-12 0V-22Q0-34 12-22V0Z', WOOD) + path('M-8-54Q0-64 8-54V-42H-8Z', BLUE) + path('M-30-100L-12-106L26-124') + tube('M-28-104H6L28-122', PINK, 5),
  wegwijzer: path('M-5 0V-116H5V0Z', WOOD) + path('M-48-108H30L46-94L30-80H-48Z', LEMON) + path('M48-72H-28L-44-58L-28-44H48Z', MINT) + path('M-34-94H18M-20-58H34'),
  vuurtoren: `<path d="M12-106L70-126V-82ZM-12-106L-70-126V-82Z" fill="${LEMON}" opacity=".6" class="bulb"/>` + path('M-26 0L-16-88H16L26 0Z', CREAM) + path('M-23-28L-20-52H20L23-28ZM-17-76L-16-88H16L17-76Z', PINK) + path('M-14-88V-112H14V-88Z', LEMON) + path('M-20-112Q0-136 20-112Z', PINK) + path('M-22-88H22'),
  luchtballon: path('M-14-26H14L10-4H-10Z', WOOD) + path('M-26-58L-12-26M26-58L12-26') + path('M0-130Q46-128 42-88Q36-58 10-50H-10Q-36-58-42-88Q-46-128 0-130Z', LILAC) + path('M0-130Q22-100 10-50H-10Q-22-100 0-130Z', LEMON),
  brievenbus: path('M-7 0V-48H7V0Z', WOOD) + path('M-42-48V-84Q-42-108-18-108H42V-48Z', PINK) + path('M-42-48V-84Q-42-108-18-108T6-84V-48Z', '#d93a63') + path('M-32-80H-4') + path('M42-92H56V-112H46V-92', LEMON),
  prikbord: path('M-50 0V-20M50 0V-20') + path('M-60-112H60V-20H-60Z', WOOD) + path('M-46-100L-16-104L-14-72L-44-68Z', CREAM) + path('M0-98H32V-66H0Z', LEMON) + path('M-30-58H2V-32H-30Z', '#ffc2d1') + path('M18-54L46-50L42-28L14-32Z', '#c9f2ff') + [[-30, -98], [16, -94], [-14, -54], [31, -48]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="${PINK}"/>`).join(''),
  kluis: path('M-42-8V0M42-8V0') + path('M-54-104H54V-8H-54Z', '#8fa7ab') + path('M-42-92H42V-20H-42Z', '#b9d3d6') + dot(0, -56, 20, LEMON) + path('M0-76V-36M-20-56H20') + dot(0, -56, 6, CREAM),
  boomhut: path('M-14 0V-56H14V0Z', DARK_WOOD) + `<circle cx="-36" cy="-84" r="30" fill="${GREEN}" ${st}/><circle cx="36" cy="-84" r="30" fill="${GREEN}" ${st}/><circle cy="-108" r="24" fill="${GREEN}" ${st}/>` + path('M-28-52V-88H28V-52Z', WOOD) + path('M-38-86L0-112L38-86Z', PINK) + path('M-10-78H10V-62H-10Z', INK) + path('M-36-52H36'),
  gordijn: path('M-58 0V-116M58 0V-116') + tube('M-64-116H64', LEMON, 5) + path('M-50-112H0Q-2-50-6-8Q-26 2-50-8Z', LILAC) + path('M50-112H0Q2-50 6-8Q26 2 50-8Z', LILAC) + path('M-34-108Q-30-50-34-8M-16-108Q-14-50-18-8M34-108Q30-50 34-8M16-108Q14-50 18-8') + `<path d="M-40-66h1M26-82h1M-26-38h1M40-44h1" stroke="${LEMON}" stroke-width="9" stroke-linecap="round"/>`,
  hangmat: path('M-58 0V-100M58 0V-100') + `<circle cx="-58" cy="-104" r="17" fill="${GREEN}" ${st}/><circle cx="58" cy="-104" r="17" fill="${GREEN}" ${st}/>` + path('M-56-76Q0-14 56-76Q0-44-56-76Z', ORANGE) + path('M-30-52L-26-42M0-50V-40M30-52L26-42'),
  kas: path('M-54 0V-64L0-112L54-64V0Z', '#c9f2ff') + path('M-18 0V-96M18 0V-96M-54-64H54') + `<g transform="scale(.7)">${flower(-50, -40, PINK)}${flower(0, -54, ORANGE)}${flower(50, -36, LILAC)}</g>`,
  sproeier: `<path d="M-4-50Q-30-104-62-44M4-50Q30-104 62-44M-2-54Q-14-118-36-96M2-54Q14-118 36-96" stroke="${BLUE}" stroke-width="6" fill="none" stroke-linecap="round" stroke-dasharray="4 11"/>` + path('M-7 0V-44H7V0Z', '#8fa7ab') + path('M-18-44H18V-56H-18Z', PINK) + `<path d="M-62-96Q0-150 62-96" stroke="${PINK}" stroke-width="5" fill="none"/><path d="M-56-90Q0-140 56-90" stroke="${LEMON}" stroke-width="5" fill="none"/><path d="M-50-84Q0-130 50-84" stroke="${MINT}" stroke-width="5" fill="none"/>`,
  bijenkast: path('M-34 0V-12M34 0V-12') + path('M-42-12H42V-38H-42Z', LEMON) + path('M-42-38H42V-64H-42Z', CREAM) + path('M-42-64H42V-90H-42Z', LEMON) + path('M-52-90H52L40-108H-40Z', WOOD) + path('M-12-24H12') + [[-56, -74], [54, -50], [30, -122]].map(([x, y]) => `<g transform="translate(${x} ${y})"><ellipse cy="-7" cx="2" rx="7" ry="5" fill="#fff" stroke="${INK}" stroke-width="2"/><ellipse rx="10" ry="7" fill="${LEMON}" stroke="${INK}" stroke-width="3"/><path d="M-2-6V6M4-5V5" stroke="${INK}" stroke-width="3"/></g>`).join(''),
  schommel: tube('M-58 0L-40-112H40L58 0', PINK, 6) + path('M-20-108L-16-34M20-108L16-34') + path('M-26-34H26V-24H-26Z', LEMON),
  wip: path('M0-38L-22 0H22Z', MINT) + tube('M-58-18L58-62', PINK, 9) + path('M-42-26V-46M42-58V-78'),
  doel: path('M-56 0V-84H56V0') + `<path d="M-38-84V0M-19-84V0M0-84V0M19-84V0M38-84V0M-56-63H56M-56-42H56M-56-21H56" stroke="#fff" stroke-width="2.5" opacity=".8"/>` + tube('M-56-2V-84H56V-2', '#fff', 4) + dot(24, -13, 13, '#fff') + `<path d="M24-20L31-15L28-7H20L17-15Z" fill="${INK}"/>`,
  lantaarn: path('M-18 0H18M0 0V-84') + `<circle cy="-100" r="30" fill="${LEMON}" opacity=".35" class="bulb"/>` + path('M-15-84L-19-112H19L15-84Z', LEMON) + path('M-24-112H24L0-130Z', PINK),
  vlag: path('M-34 0V-126') + path('M-32-120Q-8-136 14-118T58-118V-70Q36-54 14-70T-32-72Z', PINK) + `<path d="M10-112L15-99L29-98L18-90L22-77L10-84L-1-77L3-90L-8-98L6-99Z" fill="${LEMON}"/>`,
  bloemen: flower(-46, -40, PINK) + flower(-16, -60, LILAC) + flower(14, -44, ORANGE) + flower(44, -58, '#fff') + path('M-62 0Q-60-18-40-12Q-20-24 0-12Q20-24 40-12Q60-18 62 0Z', GREEN),
  bankje: path('M-44 0V-34M44 0V-34') + path('M-58-44H58V-32H-58Z', MINT) + path('M-54-80H54V-68H-54ZM-54-64H54V-52H-54Z', MINT) + path('M-42-84V-44M42-84V-44'),
  fontein: path('M-58-28H58Q52 0 32 0H-32Q-52 0-58-28Z', CREAM) + `<ellipse cy="-28" rx="58" ry="10" fill="${BLUE}" ${st}/>` + path('M-6-30V-72H6V-30Z', CREAM) + path('M-28-80H28Q20-64 0-64T-28-80Z', CREAM) + `<path d="M0-84Q-8-124-40-40M0-84Q8-124 40-40M0-84V-112" stroke="${BLUE}" stroke-width="6" fill="none" stroke-linecap="round"/>`,
  windmolen: path('M-24 0L-14-72H14L24 0Z', CREAM) + path('M-18-72Q0-100 18-72Z', PINK) + path('M-8 0V-20H8V0Z', WOOD) + `<g transform="translate(0 -76)"><g class="gear">${[0, 90, 180, 270].map((a) => `<g transform="rotate(${a})">${path('M0 0V-50') + path('M0-14H15V-50H0Z', LEMON)}</g>`).join('')}</g>${dot(0, 0, 6, PINK)}</g>`,
};
export const buildMarkup = (id: BuildId): string => BUILDS[id];

const who = (shape: string, color: string, eyes: string, mouth = 'lach') => heroMarkup({ ...DEFAULT_CHARACTER, shape, color, eyes, mouth });
/** Somebody from the village, with the feet on about 50. */
export function customerMarkup(id: CustomerId): string {
  if (id === 'mol') return MOL;
  if (id === 'uil') return who('uil', 'druif', 'slaperig');
  if (id === 'konijn') return who('konijn', 'citroen', 'blij', 'tand');
  if (id === 'vos') return who('vos', 'sinaas', 'blij');
  return animalMarkup(id);
}

const WALLS: Record<CustomerId, [string, string]> = {
  mol: ['#e8c9f2', LILAC], kikker: ['#d6f5c4', '#2f8a47'], eend: ['#c9f2ff', ORANGE], egel: ['#ffe0b8', DARK_WOOD], slak: [CREAM, PINK], slang: ['#ffd1dc', GREEN],
  hagedis: ['#fff0a8', '#1d8f7a'], gans: ['#fff', BLUE], reiger: ['#dbe7f0', '#5b7f9c'], uil: ['#cfc6ff', '#4a3f8f'], konijn: ['#ffe3ef', LEMON], vos: ['#ffdcc2', '#d9531e'],
};
/** Every other house has a round roof. */
const ROUND: CustomerId[] = ['kikker', 'slak', 'hagedis', 'uil', 'mol', 'reiger'];
export function houseMarkup(id: CustomerId): string {
  const [wall, roof] = WALLS[id], round = ROUND.includes(id);
  return path('M34-128V-98H50V-128Z', '#8fa7ab') + path('M-56 0V-78H56V0Z', wall)
    + path(round ? 'M-70-74Q-60-142 0-144Q60-142 70-74Q0-62-70-74Z' : 'M-70-74L0-142L70-74Z', roof)
    + path('M-40 0V-38Q-26-54-12-38V0Z', WOOD) + `<circle cx="-18" cy="-18" r="3" fill="${LEMON}"/>`
    + `<g class="window">${path('M8-52H42V-20H8Z', '#9ed8f0') + path('M25-52V-20M8-36H42')}</g>` + `<g class="window">${dot(0, round ? -104 : -98, 11, '#9ed8f0')}</g>`;
}

const WHEEL = (x: number) => `<circle class="wheel" cx="${x}" cy="36" r="12"/>`;
/** What gets added to the kart, one after another; the names are in nl.ts. */
const PARTS: { back?: string; front?: string }[] = [
  { front: dot(44, 4, 6, LEMON) },
  { back: path('M-48 6V-62') + path('M-48-62L-84-50L-48-38Z', LEMON) },
  { front: `<path d="M52 14L112-2V40Z" fill="${LEMON}" opacity=".5"/>` + dot(50, 18, 7, '#fff') },
  { front: `<path d="M-46 15H43M-47 25H51" stroke="${LEMON}" stroke-width="5"/>` },
  { front: path('M30-6H56L52 10H34Z', WOOD) + `<circle cx="38" cy="-9" r="5" fill="${PINK}"/><circle cx="48" cy="-10" r="5" fill="${MINT}"/>` },
  { back: path('M-34 6V-82M28 6V-82'), front: path('M-46-78Q-4-116 42-78Q28-70 20-78Q10-70-2-78Q-14-70-24-78Q-36-70-46-78Z', MINT) },
  { front: path('M-50-2H-66L-92-20V24L-66 8H-50Z', ORANGE) + `<ellipse cx="-92" cy="2" rx="7" ry="22" fill="#8a3a10" ${st}/>` },
  { front: [-36, -14, 8, 30].map((x, i) => `<circle cx="${x}" cy="-66" r="6" fill="${[PINK, LEMON, BLUE, ORANGE][i]}" ${st}/>`).join('') },
  { front: path('M8 20Q-18-20-44-12Q-36-4-39 4Q-28 4-27 13Q-14 12-10 21Q0 26 8 20Z', '#fff') },
  { front: path('M-20-100L-24-124L-12-114L-4-128L4-114L16-124L12-100Z', LEMON) },
];
export const KART_PARTS = PARTS.length;
/** After the last part the kart gets another colour for each new one. */
const PAINT = [PINK, BLUE, LILAC, MINT, ORANGE, LEMON];
/** The delivery kart, drawn around 0,0 with the wheels on 48. */
export function kartMarkup(parts: number, driver: string): string {
  const on = PARTS.slice(0, parts), paint = PAINT[Math.max(0, parts - KART_PARTS) % PAINT.length]!;
  return on.map((x) => x.back ?? '').join('')
    + path('M-50 8V-24H-22V8Z', WOOD) + path('M-36-24V8M-50-8H-22', 'none')
    + `<g transform="translate(4 -22) scale(.62)">${driver}</g>` + path('M-46 6H34L52 22V34H-50Z', paint) + WHEEL(-28) + WHEEL(32)
    + on.map((x) => x.front ?? '').join('');
}

/** A parcel with a bow. */
export const parcelMarkup = (color = WOOD): string => path('M-30-44H30V0H-30Z', color) + path('M-7-44H7V0H-7Z', LEMON) + path('M0-44Q-26-68-24-48Q-20-42 0-44Q20-42 24-48Q26-68 0-44Z', LEMON);

/** Own ideas stand next to the house, and what goes with any house in front of it. */
const OWN_AT = [[262, 232, 0.86], [380, 236, 0.86], [474, 222, 0.72]] as const;
const EXTRA_AT = [[238, 288, 0.5], [306, 292, 0.5], [374, 290, 0.5], [438, 292, 0.5], [494, 288, 0.5], [44, 290, 0.5]] as const;
interface PlotOptions { night?: boolean; /** The customer is at home. */ home?: boolean; /** The newest thing drops in. */ fresh?: boolean; /** Nobody knows yet who lives here. */ secret?: boolean; wave?: boolean }

/** One garden in the village, 540 by 300: a house, who lives there and everything that was built. */
export function plotSvg(id: CustomerId, own: BuildId[], extras: BuildId[], { night, home = true, fresh, secret, wave }: PlotOptions = {}): SVGSVGElement {
  const newest = fresh ? [...own, ...extras].at(-1) : undefined;
  const put = (b: BuildId, [x, y, k]: readonly [number, number, number]) => s('g', { transform: `translate(${x} ${y}) scale(${k})` }, markup(BUILDS[b], b === newest ? { class: 'prop' } : {}));
  return s('svg', { viewBox: '0 0 540 300', preserveAspectRatio: 'xMidYMax slice', class: `plot-view${night ? ' evening' : ''}${secret ? ' secret' : ''}`, 'aria-hidden': 'true' },
    s('rect', { class: 'sky', x: -300, y: -300, width: 1200, height: 700 }),
    markup(night ? [[60, 40], [150, 24], [300, 52], [400, 20], [505, 66], [230, 88]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#ffe9a8"/>`).join('') + '<circle cx="452" cy="44" r="24" fill="#ffe9a8"/>' : '<circle cx="470" cy="46" r="26" fill="#ffe066"/><path d="M196 54q6-24 30-18q20-22 38 2q28-2 24 20H200Z" fill="#fff" opacity=".8"/>'),
    s('path', { class: 'hill far-hill', d: 'M-300 400V190Q-60 120 130 180T420 160T840 190V400Z' }), s('path', { class: 'hill', d: 'M-300 400V222Q0 196 270 214T840 210V400Z' }),
    markup('<path d="M-300 262Q200 244 840 264V284Q200 264-300 284Z" fill="#e6c38a" opacity=".55"/>'),
    s('g', { transform: 'translate(92 226)' }, markup(houseMarkup(id))),
    ...own.map((b, i) => put(b, OWN_AT[i % 3]!)),
    home && !secret && s('g', { transform: 'translate(172 236) scale(.84)' }, s('g', { class: wave ? 'greet' : '' }, markup(customerMarkup(id)))),
    ...extras.map((b, i) => put(b, EXTRA_AT[i % 6]!)));
}
