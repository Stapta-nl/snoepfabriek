import { COLORS, type Character } from '../content/character';
import type { Actor } from '../content/story';
import { animalMarkup } from './animals';
import { markup, s } from './dom';

const INK = '#2a1430';

/** Snouts and beaks need the mouth a little lower. */
const LOW_MOUTH = ['kat', 'hond', 'konijn', 'vos', 'panda', 'pinguin', 'uil', 'eenhoorn', 'draakje'];

const CANDIES: Record<string, string> = {
  winegum: '<path class="b" d="M-40 44Q-46-44 0-46Q46-44 40 44Q0 56-40 44Z"/>',
  spekje: '<rect class="b" x="-42" y="-42" width="84" height="92" rx="24"/><path d="M-42 26Q0 40 42 26" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="10"/>',
  beer: '<circle class="b" cx="-28" cy="-38" r="15"/><circle class="b" cx="28" cy="-38" r="15"/><path class="b" d="M-40-6Q-40-46 0-46Q40-46 40-6Q48 48 0 50Q-48 48-40-6Z"/><ellipse cy="32" rx="22" ry="13" fill="#fff" fill-opacity=".3"/>',
  ster: '<path class="b" stroke-width="16" d="M0-46L14-15L46-10L22 12L29 44L0 28L-29 44L-22 12L-46-10L-14-15Z"/>',
  lolly: '<path d="M0 40V56" stroke="#fff" stroke-width="10"/><circle class="b" r="46"/><path d="M0 0a10 10 0 1 1 14 10a26 26 0 1 1 14-34a40 40 0 0 1 8 32" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="8" stroke-linecap="round"/>',
  boon: '<path class="b" d="M-34-28Q-14-56 18-42Q48-26 40 14Q32 52-4 50Q-40 46-36 18Q-28 0-36-10Q-40-20-34-28Z"/>',
};

const BODY = '<path class="b" d="M-38-4Q-40-46 0-46Q40-46 38-4Q46 50 0 50Q-46 50-38-4Z"/>';
const patch = (d: string, fill = '#fff', opacity = 1) => `<path d="${d}" fill="${fill}" fill-opacity="${opacity}"/>`;
const FACE = 'M0 26Q-32 26-30-4Q-28-24-14-22Q-4-22 0-12Q4-22 14-22Q28-24 30-4Q32 26 0 26Z';
const nose = (fill = INK) => `<path d="M-5 3H5L0 9Z" fill="${fill}" stroke="${fill}" stroke-width="3" stroke-linejoin="round"/>`;

const SHAPES: Record<string, string> = {
  ...CANDIES,
  kat: '<path d="M34 40Q66 44 58 8" fill="none" class="b tail" stroke-width="13" stroke-linecap="round"/><path class="b" d="M-39-16L-42-62L-10-42ZM39-16L42-62L10-42Z"/>' + patch('M-34-34L-36-52L-22-43ZM34-34L36-52L22-43Z', '#ffc2d1') + BODY + nose('#ff7c9c') + '<path d="M-26 8H-48M-26 14L-46 20M26 8H48M26 14L46 20" stroke="#2a1430" stroke-width="3" stroke-linecap="round"/>',
  hond: BODY + patch(FACE, '#fff', 0.75) + '<path class="b" d="M-28-42Q-60-44-56 4Q-52 22-38 8Q-38-20-28-42ZM28-42Q60-44 56 4Q52 22 38 8Q38-20 28-42Z"/><path d="M-28-42Q-60-44-56 4Q-52 22-38 8Q-38-20-28-42ZM28-42Q60-44 56 4Q52 22 38 8Q38-20 28-42Z" fill="#2a1430" fill-opacity=".3"/>' + nose(),
  konijn: '<path class="b" d="M-34-34Q-44-92-24-90Q-8-88-10-40ZM34-34Q44-92 24-90Q8-88 10-40Z"/>' + patch('M-28-44Q-32-80-24-80Q-16-80-17-46ZM28-44Q32-80 24-80Q16-80 17-46Z', '#ffc2d1') + BODY + patch('M0 48Q-24 48-22 34Q-14 26 0 26Q14 26 22 34Q24 48 0 48Z', '#fff', 0.6) + nose('#ff7c9c'),
  vos: '<path class="b" d="M30 44Q74 50 62 4Q44 12 36 26Z"/>' + patch('M62 4Q70 26 60 34Q50 24 52 9Z') + '<path class="b" d="M-40-14L-46-64L-8-42ZM40-14L46-64L8-42Z"/>' + patch('M-36-36L-39-52L-24-43ZM36-36L39-52L24-43Z', INK) + BODY + patch('M-37 6Q-20 0 0 8Q20 0 37 6Q30 40 0 42Q-30 40-37 6Z') + nose(),
  panda: '<circle cx="-30" cy="-40" r="16" fill="#2a1430"/><circle cx="30" cy="-40" r="16" fill="#2a1430"/>' + BODY + patch(FACE) + '<ellipse cx="-16" cy="-4" rx="14" ry="17" fill="#2a1430" fill-opacity=".35" transform="rotate(18 -16 -4)"/><ellipse cx="16" cy="-4" rx="14" ry="17" fill="#2a1430" fill-opacity=".35" transform="rotate(-18 16 -4)"/>' + nose(),
  kikker: '<circle class="b" cx="-22" cy="-40" r="19"/><circle class="b" cx="22" cy="-40" r="19"/><circle cx="-22" cy="-40" r="14" fill="#fff" fill-opacity=".85"/><circle cx="22" cy="-40" r="14" fill="#fff" fill-opacity=".85"/><path class="b" d="M-48 6Q-46-38 0-38Q46-38 48 6Q50 50 0 50Q-50 50-48 6Z"/>' + patch('M0 47Q-32 47-30 30Q0 20 30 30Q32 47 0 47Z', '#fff', 0.5) + '<circle cx="-34" cy="10" r="7" fill="#ff7c9c" fill-opacity=".7"/><circle cx="34" cy="10" r="7" fill="#ff7c9c" fill-opacity=".7"/>',
  pinguin: '<path class="b" d="M-34-2Q-62 12-54 34Q-42 30-34 18ZM34-2Q62 12 54 34Q42 30 34 18Z"/>' + BODY + patch('M0 46Q-34 46-31 10Q-33-24-14-24Q-4-24 0-14Q4-24 14-24Q33-24 31 10Q34 46 0 46Z') + '<path d="M-9 1H9L0 12Z" fill="#ff8a3d" stroke="#2a1430" stroke-width="3" stroke-linejoin="round"/>',
  uil: '<path class="b" d="M-38-20L-42-60L-14-44ZM38-20L42-60L14-44Z"/>' + BODY + '<circle cx="-16" cy="-4" r="18" fill="#fff"/><circle cx="16" cy="-4" r="18" fill="#fff"/>' + '<path d="M-7 5H7L0 16Z" fill="#ff8a3d" stroke="#2a1430" stroke-width="3" stroke-linejoin="round"/><path d="M-18 32Q-12 40-6 32Q0 40 6 32Q12 40 18 32" fill="none" stroke="#2a1430" stroke-opacity=".5" stroke-width="4"/>',
  cupcake: '<path d="M-36 6H36L27 50Q0 56-27 50Z" fill="#fff6dc"/><path d="M-19 26L-16 51M19 26L16 51M0 36V53" stroke="#e8b98a" stroke-width="5"/><path class="b" d="M-46 6Q-52-14-36-18Q-38-36-20-36Q-14-50 2-48Q20-48 21-35Q40-36 37-18Q52-14 46 6Q40 18 29 10Q18 20 0 13Q-18 20-29 10Q-40 18-46 6Z"/><g stroke-width="5" stroke-linecap="round"><path d="M-30-26L-25-30M33 0L38-4" stroke="#fff6dc"/><path d="M26-27L31-23M-39-6L-34-2" stroke="#35d6b5"/><path d="M0-40L6-38" stroke="#ffd23f"/></g>',
  octopus: '<path class="b" d="M-41-4Q-42-46 0-46Q42-46 41-4Q41 14 52 20Q64 32 54 46Q42 56 33 45Q28 58 14 56Q2 54 0 45Q-2 54-14 56Q-28 58-33 45Q-42 56-54 46Q-64 32-52 20Q-41 14-41-4Z"/><g fill="#fff" fill-opacity=".55"><circle cx="-48" cy="36" r="5"/><circle cx="-38" cy="43" r="3.5"/><circle cx="48" cy="36" r="5"/><circle cx="38" cy="43" r="3.5"/><circle cx="-16" cy="47" r="4"/><circle cx="16" cy="47" r="4"/></g><path d="M-34 45Q-40 36-34 28M34 45Q40 36 34 28M0 45V37" fill="none" stroke="#2a1430" stroke-opacity=".35" stroke-width="4" stroke-linecap="round"/><circle cx="27" cy="-27" r="5" fill="#fff" fill-opacity=".35"/><circle cx="16" cy="-35" r="3.5" fill="#fff" fill-opacity=".35"/>',
  eenhoorn: '<path d="M22-42Q50-40 48-14Q60-4 52 12Q60 26 46 38Q30 20 34-6Z" fill="#a77bff"/><path d="M30-36Q46-30 43-10Q52 2 46 14" fill="none" stroke="#35d6b5" stroke-width="6" stroke-linecap="round"/><path class="b" d="M-38-14L-38-60L-14-42ZM38-14L38-60L14-42Z"/>' + patch('M-33-34L-34-51L-22-42ZM33-34L34-51L22-42Z', '#ffc2d1') + BODY + '<path d="M-9-40L0-86L9-40Z" fill="#ffd23f" stroke="#2a1430" stroke-width="3" stroke-linejoin="round"/><path d="M-6-54L7-59M-4-66L4-69" stroke="#c98a10" stroke-width="3"/>' + patch('M0 46Q-32 46-29 22Q-24 6 0 6Q24 6 29 22Q32 46 0 46Z', '#fff', 0.6) + '<path d="M-24-44Q-6-54 10-44Q6-28-10-28Q-14-22-24-22Q-32-32-24-44Z" fill="#ff8fb3"/><circle cx="-9" cy="12" r="2.8" fill="#2a1430"/><circle cx="9" cy="12" r="2.8" fill="#2a1430"/>',
  draakje: '<path class="b" d="M28 46Q50 52 50 38L43 40L51 24L62 36L56 38Q60 58 32 55Z"/><path class="b" d="M-32 6L-61-24Q-58-6-62 8Q-54 4-50 16Q-44 12-36 22ZM32 6L61-24Q58-6 62 8Q54 4 50 16Q44 12 36 22Z"/><path d="M-32 6L-61-24Q-58-6-62 8Q-54 4-50 16Q-44 12-36 22ZM32 6L61-24Q58-6 62 8Q54 4 50 16Q44 12 36 22Z" fill="#fff" fill-opacity=".45"/><path d="M-33-32Q-36-44-31-56Q-22-50-18-40ZM33-32Q36-44 31-56Q22-50 18-40Z" fill="#fff6dc"/>' + BODY + '<path d="M-15-40L-11-55L-5-46L0-64L5-46L11-55L15-40Q0-32-15-40Z" fill="#ffd23f"/>' + patch('M0 48Q-26 48-24 34Q-14 28 0 28Q14 28 24 34Q26 48 0 48Z', '#fff6dc', 0.8) + '<path d="M-15 36H15M-12 43H12" stroke="#2a1430" stroke-opacity=".25" stroke-width="3"/><circle cx="-6" cy="8" r="2.8" fill="#2a1430"/><circle cx="6" cy="8" r="2.8" fill="#2a1430"/><circle cx="-29" cy="10" r="6" fill="#fff" fill-opacity=".4"/><circle cx="29" cy="10" r="6" fill="#fff" fill-opacity=".4"/>',
  robot: '<path d="M28-40V-62" stroke="#fff6dc" stroke-width="5"/><circle cx="28" cy="-66" r="8" fill="#ffd23f"/><rect class="b" x="-56" y="-12" width="20" height="26" rx="8"/><rect class="b" x="36" y="-12" width="20" height="26" rx="8"/><path d="M-50-5V7M50-5V7" stroke="#2a1430" stroke-opacity=".35" stroke-width="4" stroke-linecap="round"/><rect class="b" x="-42" y="-44" width="84" height="94" rx="17"/><rect x="-33" y="-27" width="66" height="60" rx="15" fill="#fff6dc" fill-opacity=".85"/><circle cx="-14" cy="41" r="4" fill="#ffd23f"/><circle cy="41" r="4" fill="#fff6dc"/><circle cx="14" cy="41" r="4" fill="#35d6b5"/>',
};

/** The Grey Blob, but in any colour you like. */
SHAPES.vlek = '<path class="b" d="M-42 40Q-56 8-38-14Q-40-46-12-42Q4-56 20-42Q46-40 40-12Q56 8 42 38Q34 54 18 47Q2 58-14 48Q-34 56-42 40Z"/><circle cx="-27" cy="27" r="7" fill="#fff" fill-opacity=".4"/><circle cx="29" cy="20" r="9" fill="#fff" fill-opacity=".4"/><circle cx="14" cy="37" r="4.5" fill="#fff" fill-opacity=".4"/>';

const dot = (x: number) => `<ellipse cx="${x}" cy="-9" rx="6.5" ry="10" fill="${INK}"/><circle cx="${x + 2}" cy="-13" r="2.6" fill="#fff"/>`;
const line = (d: string) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
const EYES: Record<string, string> = {
  rond: dot(-15) + dot(15),
  blij: line('M-22-6Q-15-18-8-6M8-6Q15-18 22-6'),
  stoer: dot(-15) + dot(15) + line('M-25-25L-8-19M25-25L8-19'),
  slaperig: line('M-22-8H-8M8-8H22') + line('M-20-8Q-15 0-10-8M10-8Q15 0 20-8'),
  knipoog: dot(-15) + line('M8-8Q15-16 22-8'),
};
const MOUTHS: Record<string, string> = {
  lach: line('M-10 9Q0 20 10 9'),
  grijns: `<path d="M-14 8H14Q12 26 0 26Q-12 26-14 8Z" fill="${INK}"/><path d="M-11 9H11V13H-11Z" fill="#fff"/>`,
  oeps: `<ellipse cy="15" rx="6" ry="8" fill="${INK}"/>`,
  tong: line('M-10 9Q0 20 10 9') + `<path d="M0 14H9V20A4.5 4.5 0 0 1 0 20Z" fill="#ff7c9c" stroke="${INK}" stroke-width="2"/>`,
  tand: line('M-10 10Q0 16 10 10') + '<path d="M1 13H8V20H1Z" fill="#fff"/>',
};
const st = `stroke="${INK}" stroke-width="4" stroke-linejoin="round"`;
const HATS: Record<string, string> = {
  geen: '',
  pet: `<path d="M-28-40Q-26-66 0-66Q26-66 28-40Z" fill="#4aa8ff" ${st}/><path d="M4-44H44Q42-34 28-36H4Z" fill="#2273c9" ${st}/>`,
  koksmuts: `<path d="M-22-40V-54Q-42-60-32-74Q-20-86-8-78Q4-90 18-78Q38-78 34-62Q32-56 22-54V-40Z" fill="#fff" ${st}/>`,
  strik: `<path d="M0-44L-24-58V-32ZM0-44L24-58V-32Z" fill="#ffd23f" ${st}/><circle cy="-45" r="7" fill="#ff8a3d" ${st}/>`,
  detective: `<path d="M-26-42Q-24-70 0-70Q24-70 26-42Z" fill="#b9774a" ${st}/><path d="M-46-38Q0-52 46-38Q0-32-46-38Z" fill="#8a5230" ${st}/><path d="M-12-68V-44M12-68V-44M-24-56H24" stroke="#8a5230" stroke-width="3"/>`,
  helm: `<path d="M-40-26Q-42-68 0-68Q42-68 40-26Z" fill="#ff4f79" ${st}/><path d="M-8-67V-27H8V-67" fill="#fff"/><path d="M-41-28H41" ${st}/>`,
  tovenaar: `<path d="M-26-42Q-6-66 6-92Q14-66 26-42Z" fill="#7450d8" ${st}/><path d="M-40-38Q0-52 40-38Q0-30-40-38Z" fill="#7450d8" ${st}/><circle cx="4" cy="-62" r="4" fill="#ffd23f"/><circle cx="-7" cy="-51" r="3" fill="#ffd23f"/>`,
  bloem: `<g ${st}><circle cx="20" cy="-56" r="8" fill="#fff"/><circle cx="34" cy="-50" r="8" fill="#fff"/><circle cx="30" cy="-36" r="8" fill="#fff"/><circle cx="16" cy="-36" r="8" fill="#fff"/><circle cx="12" cy="-48" r="8" fill="#fff"/></g><circle cx="23" cy="-45" r="7" fill="#ffd23f"/>`,
  lelie: `<path d="M-44-40Q0-58 44-40Q0-28-44-40Z" fill="#5cc26a" ${st}/><g fill="#ff8fb3" ${st}><path d="M0-44Q-30-50-26-70Q-8-68 0-44ZM0-44Q30-50 26-70Q8-68 0-44Z"/><path d="M0-44Q-14-64 0-80Q14-64 0-44Z"/></g>`,
  rietje: `<path d="M-20-42L-16-72H20L24-42Z" fill="#ffd23f" ${st}/><path d="M6-72L14-92L32-88" fill="none" stroke="#ff4f79" stroke-width="7"/><path d="M-22-56H25" stroke="#fff" stroke-width="6"/>`,
  mijnlamp: `<path d="M-34-34Q-34-70 0-70Q34-70 34-34Z" fill="#ffd23f" ${st}/><path d="M-42-34H42" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><circle cy="-53" r="17" fill="#ffe9a8" fill-opacity=".5"/><circle cy="-53" r="10" fill="#fff" ${st}/>`,
  ijsje: `<path d="M-22-52L6-94L24-52Z" fill="#e0985a" ${st}/><path d="M-12-66L16-60M-4-78L20-66M14-76L-8-56" stroke="#8a5230" stroke-width="3"/><path d="M-32-40Q-36-60-14-58Q0-66 16-58Q36-60 32-40Q26-28 18-38Q10-22 0-38Q-10-26-16-38Q-26-28-32-40Z" fill="#ff8fb3" ${st}/>`,
  regenboog: `<path d="M-34-36Q-34-82 0-82Q34-82 34-36" fill="none" stroke="${INK}" stroke-width="30"/>${['#ff4f79', '#ffd23f', '#4aa8ff'].map((c, i) => `<path d="M${-42 + i * 8}-36Q${-42 + i * 8} ${-90 + i * 8} 0 ${-90 + i * 8}Q${42 - i * 8} ${-90 + i * 8} ${42 - i * 8}-36" fill="none" stroke="${c}" stroke-width="8"/>`).join('')}<path d="M-54-34Q-54-46-40-44Q-32-52-24-42Q-14-40-18-30H-46Q-54-28-54-34ZM54-34Q54-46 40-44Q32-52 24-42Q14-40 18-30H46Q54-28 54-34Z" fill="#fff" ${st}/>`,
  wolk: `<path d="M-38-38Q-50-58-28-62Q-20-84 4-76Q30-82 32-60Q50-54 38-38Q0-30-38-38Z" fill="#ffc0d9" ${st}/><path d="M-22-50Q-14-62 0-56M8-62Q18-66 22-56" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`,
  proefmuts: `<path d="M-26-40V-52Q-46-56-38-72Q-28-84-14-76Q0-92 16-78Q34-84 38-68Q42-54 26-52V-40Z" fill="#a77bff" ${st}/><path d="M-26-41H26V-51H-26Z" fill="#ffd23f" ${st}/><circle cx="-12" cy="-65" r="4" fill="#ffd23f"/><circle cx="8" cy="-70" r="4" fill="#35d6b5"/><circle cx="22" cy="-62" r="4" fill="#ff8fb3"/>`,
  kompas: `<path d="M-34-38Q0-50 34-38" fill="none" stroke="#8a5230" stroke-width="9" stroke-linecap="round"/><circle cy="-58" r="21" fill="#ffd23f" ${st}/><circle cy="-58" r="14" fill="#fff6dc"/><path d="M-5-56L8-69L5-60Z" fill="#ff4f79" stroke="#ff4f79" stroke-width="2"/><path d="M-5-56L-8-47L5-60Z" fill="#4aa8ff" stroke="#4aa8ff" stroke-width="2"/>`,
  kroon: `<path d="M-28-38L-32-68L-14-54L0-76L14-54L32-68L28-38Z" fill="#ffd23f" ${st}/><circle cy="-49" r="5" fill="#ff4f79"/>`,
};

/** Where a scarf goes and how far it reaches to each side. Most bodies are the same width there. */
const NECK: Record<string, [y: number, reach: number]> = { ster: [35, 27], lolly: [39, 26], boon: [40, 34], cupcake: [42, 30], octopus: [36, 41], spekje: [41, 43], kikker: [40, 42], winegum: [40, 41] };
/** Accessories: what is drawn behind the body and what in front of it. */
const EXTRAS: Record<string, (c: Character) => { back?: string; front?: string }> = {
  geen: () => ({}),
  bril: (c) => {
    const [x, y] = c.shape === 'kikker' ? [22, -39] : [16, -3];
    return { front: `<g fill="#fff" fill-opacity=".25" stroke="#2273c9" stroke-width="4.5"><circle cx="${-x}" cy="${y}" r="14.5"/><circle cx="${x}" cy="${y}" r="14.5"/></g><path d="M${14.5 - x} ${y}Q0 ${y - 5} ${x - 14.5} ${y}M${-x - 14} ${y - 2}L${-x - 21} ${y - 6}M${x + 14} ${y - 2}L${x + 21} ${y - 6}" fill="none" stroke="#2273c9" stroke-width="4.5" stroke-linecap="round"/>` };
  },
  sjaal: (c) => {
    const [y, w] = NECK[c.shape] ?? [40, 41];
    return { front: `<g transform="translate(0 ${y})"><path d="M${w * 0.35} 0L${w * 0.35 + 18} 0L${w * 0.35 + 21} 24H${w * 0.35 + 3}Z" fill="#35d6b5" ${st}/><path d="M${w * 0.35 + 2} 15H${w * 0.35 + 19}" stroke="#fff6dc" stroke-width="5"/><path d="M${-w}-7Q0 5 ${w}-7L${w - 1} 6Q0 17 ${1 - w} 6Z" fill="#35d6b5" ${st}/><path d="M${-w * 0.55}-2L${-w * 0.55} 9M${-w * 0.15} 1V11M${w * 0.25} 1V11M${w * 0.65}-3V8" stroke="#fff6dc" stroke-width="5"/></g>` };
  },
  ballon: () => ({ back: `<path d="M-40 24Q-56 4-46-34" fill="none" stroke="#fff6dc" stroke-width="3"/><path d="M-46-38L-51-31H-41Z" fill="#ff4f79" ${st}/><ellipse cx="-46" cy="-57" rx="14" ry="18" fill="#ff4f79" ${st}/><path d="M-53-60Q-53-68-47-70" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>` }),
  vleugels: () => ({ back: [1, -1].map((side) => `<g transform="scale(${side} 1)"><path d="M28 6Q34-42 58-42Q66-20 50-2Q64 4 58 22Q46 34 28 18Z" fill="#bfeaff" ${st}/><path d="M36-4Q42-24 54-32M36 8Q46 8 53 16" fill="none" stroke="#4aa8ff" stroke-width="3" stroke-linecap="round"/></g>`).join('') }),
  cape: () => ({ back: `<path d="M-30-22Q-46 6-58 50Q-44 60-30 53Q-14 62 0 54Q14 62 30 53Q44 60 58 50Q46 6 30-22Z" fill="#e0342f" ${st}/>`, front: `<path d="M-37 30Q0 50 37 30" fill="none" stroke="#e0342f" stroke-width="6"/><circle cy="41" r="7" fill="#ffd23f" ${st}/>` }),
  paraplu: () => ({ back: `<path d="M50 46V-44" stroke="#8a5230" stroke-width="6" stroke-linecap="round"/><path d="M18-40Q20-76 50-78Q80-76 82-40Q74-48 66-40Q58-48 50-40Q42-48 34-40Q26-48 18-40Z" fill="#a77bff" ${st}/><path d="M50-78Q38-62 34-40M50-78Q62-62 66-40" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="4"/>` }),
  poes: () => ({ front: `<g transform="translate(38 12) scale(.36)">${poesMarkup(true)}</g>` }),
  lepel: () => ({ front: `<path d="M46 48V4" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M46 48V4" stroke="#ffd23f" stroke-width="6" stroke-linecap="round"/><ellipse cx="46" cy="-10" rx="12" ry="17" fill="#ffd23f" ${st}/><path d="M41-17Q44-22 49-20" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>` }),
  medaille: () => ({ front: `<path d="M-30 27L0 43L30 27" fill="none" stroke="#4aa8ff" stroke-width="7" stroke-linejoin="round"/><circle cy="46" r="11" fill="#ffd23f" ${st}/><path d="M0 39L2 44H7L3 47L5 52L0 49L-5 52L-3 47L-7 44H-2Z" fill="#ff8a3d"/>` }),
};

/** What hangs behind the hero. Drawn apart when something, such as arms, goes in between. */
export const behindMarkup = (c: Character) => EXTRAS[c.extra]!(c).back ?? '';

/** Hero markup, centred on 0,0 and roughly 100 units high. */
export function heroMarkup(c: Character, behind = behindMarkup(c)): string {
  const frog = c.shape === 'kikker';
  const shine = '<path d="M-24-18Q-24-32-12-34" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="6" stroke-linecap="round"/>';
  return `${behind}<g fill="${COLORS[c.color]}" class="hero-body"><ellipse cx="-18" cy="52" rx="13" ry="8" fill="${INK}"/><ellipse cx="18" cy="52" rx="13" ry="8" fill="${INK}"/>${SHAPES[c.shape]}</g>` +
    (frog ? '' : shine) + `<g transform="translate(0 6)"><g transform="${frog ? 'translate(0 -36) scale(1.45 1)' : ''}"><g class="eyes">${EYES[c.eyes]}</g></g><g transform="translate(0 ${LOW_MOUTH.includes(c.shape) ? 5 : 0})">${MOUTHS[c.mouth]}</g></g>${EXTRAS[c.extra]!(c).front ?? ''}<g transform="translate(0 ${frog ? -13 : 2})">${HATS[c.hat]}</g>`;
}

export function heroSvg(c: Character, cls = 'hero'): SVGSVGElement {
  return s('svg', { viewBox: '-62 -96 124 162', class: cls, 'aria-hidden': 'true' }, markup(heroMarkup(c)));
}

/** The licorice cat, asleep or awake. */
export const poesMarkup = (awake: boolean): string => `<g fill="#75619c" class="hero-body">${SHAPES.kat}</g><path d="M-30 36Q0 52 30 36" fill="none" stroke="#ff4f79" stroke-width="7" stroke-linecap="round"/><circle cy="45" r="6" fill="#ffd23f" ${st}/><g transform="translate(0 6)"><g class="eyes">${awake ? '<circle cx="-15" cy="-9" r="12" fill="#ffe93f"/><circle cx="15" cy="-9" r="12" fill="#ffe93f"/>' + EYES.rond : line('M-22-10Q-15-3-8-10M8-10Q15-3 22-10')}</g><g transform="translate(0 5)">${line('M-10 8Q-5 14 0 8Q5 14 10 8')}</g></g>`;

const BLOB = 'M-116 92Q-156 50-122 8Q-142-58-86-66Q-66-118-10-96Q40-124 74-78Q134-74 122-14Q156 34 122 84Q96 122 52 104Q6 130-40 106Q-92 124-116 92Z';
const TASTES: [x: number, y: number, r: number, fill: string][] = [[-78, 52, 30, '#ff4f79'], [84, 44, 27, '#ffd23f'], [-20, -74, 25, '#35d6b5'], [82, -42, 23, '#ff8a3d'], [20, 84, 26, '#4aa8ff'], [-92, -24, 24, '#a77bff'], [-34, 88, 17, '#7ed957'], [46, -84, 16, '#ff8fb3'], [112, 6, 15, '#4aa8ff'], [-108, 24, 13, '#ffd23f']];
/** The Blob as big as a house. Every flavour he remembers is a stain of colour; `stains` says how many. */
export const blobMarkup = (stains = TASTES.length, happy = true): string => `<path d="${BLOB}" fill="${happy ? '#ffb3cf' : '#8f8a94'}" ${st}/>${TASTES.slice(0, stains).map(([x, y, r, fill]) => `<circle class="stain" cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`).join('')}<path d="M-92-30Q-84-58-58-62" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="11" stroke-linecap="round"/>
<g class="kolos-eyes"><circle cx="-36" cy="-14" r="23" fill="#fff" ${st}/><circle cx="36" cy="-14" r="23" fill="#fff" ${st}/><circle cx="-32" cy="-8" r="11" fill="${INK}"/><circle cx="32" cy="-8" r="11" fill="${INK}"/>${happy ? '' : `<path d="M-64-38L-22-50M64-38L22-50" stroke="${INK}" stroke-width="10" stroke-linecap="round"/><path d="M58 8Q74 32 58 36Q42 32 58 8Z" fill="#8fdcff" ${st}/>`}</g>
${happy ? `<path d="M-40 34Q0 28 40 34Q34 70 0 70Q-34 70-40 34Z" fill="${INK}"/><path d="M-20 62Q0 48 20 62Q10 69 0 69Q-10 69-20 62Z" fill="#ff7c9c"/>` : `<path d="M-32 54Q0 30 32 54" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>`}`;
export const STAINS = TASTES.length;

export const GREY_BLOB = `<path d="M-34 24Q-44-8-20-22Q-6-40 14-26Q42-22 36 6Q46 28 18 28Q4 38-10 28Z" fill="#8f8a94" ${st}/>${line('M-22-14L-8-8M22-14L8-8')}<circle cx="-12" r="5" fill="#fff"/><circle cx="12" r="5" fill="#fff"/>${line('M-10 16Q0 9 10 16')}`;

export const KOLOS = `<path d="M-120 110Q-150 20-104-40Q-90-124 0-124Q90-124 104-40Q150 20 120 110Q60 132 0 122Q-60 132-120 110Z" fill="#ff8fb3" ${st}/>
<path d="M-128 20Q-176 30-168 84Q-140 96-118 66ZM128 20Q176 30 168 84Q140 96 118 66Z" fill="#ff8fb3" ${st}/>
<path d="M-84 90Q-40 66 10 96T92 84" fill="none" stroke="#8f8a94" stroke-width="16" stroke-linecap="round"/>
<circle cx="-66" cy="-66" r="16" fill="#8f8a94"/><circle cx="76" cy="-4" r="20" fill="#8f8a94"/><path d="M-76-20Q-76-70-40-92" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="12" stroke-linecap="round"/>
<g class="kolos-eyes"><circle cx="-36" cy="-24" r="22" fill="#fff" ${st}/><circle cx="36" cy="-24" r="22" fill="#fff" ${st}/><circle cx="-32" cy="-18" r="9" fill="${INK}"/><circle cx="32" cy="-18" r="9" fill="${INK}"/><path d="M-66-60L-18-42M66-60L18-42" stroke="${INK}" stroke-width="10" stroke-linecap="round"/></g>
<path d="M-50 30Q0 6 50 30Q44 64 0 62Q-44 64-50 30Z" fill="${INK}"/><path d="M-34 24L-24 42L-14 20ZM14 20L24 42L34 24Z" fill="#fff"/>`;

/** All his colour back, and a friend. */
const GLAD_KOLOS = KOLOS.replaceAll('#8f8a94', '#ff6a98').replace('M-66-60L-18-42M66-60L18-42', 'M-60-54Q-40-68-20-60M60-54Q40-68 20-60')
  .replace('M-50 30Q0 6 50 30Q44 64 0 62Q-44 64-50 30Z', 'M-50 16Q0 34 50 16Q42 66 0 66Q-42 66-50 16Z').replace('M-34 24L-24 42L-14 20ZM14 20L24 42L34 24Z', 'M-34 22L-26 38L-15 26ZM15 26L26 38L34 22Z');

export const GORGEL = `<path d="M-122 116Q-150 60-128 10Q-150-30-108-56Q-104-104-54-98Q-28-140 16-116Q66-134 82-88Q130-76 116-28Q148 16 126 62Q140 100 118 116Q60 134 0 124Q-60 134-122 116Z" fill="#5fd6a0" ${st}/>
<path d="M-108-56Q-104-104-54-98Q-28-140 16-116Q66-134 82-88Q130-76 116-28Q90-52 60-34Q30-62 0-38Q-30-64-62-36Q-90-54-128 10Q-150-30-108-56Z" fill="#e9fff4"/>
<circle cx="-86" cy="66" r="13" fill="#e9fff4" fill-opacity=".7"/><circle cx="92" cy="50" r="17" fill="#e9fff4" fill-opacity=".7"/><circle cx="68" cy="92" r="9" fill="#e9fff4" fill-opacity=".7"/>
<path d="M-126 40Q-176 20-182 64Q-164 96-120 78ZM126 40Q176 20 182 64Q164 96 120 78Z" fill="#5fd6a0" ${st}/>
<path d="M74-104L104-176L134-168" fill="none" stroke="#ff4f79" stroke-width="16" stroke-linejoin="round"/>
<g class="kolos-eyes"><circle cx="-38" cy="-8" r="24" fill="#fff" ${st}/><circle cx="38" cy="-8" r="24" fill="#fff" ${st}/><circle cx="-34" cy="-2" r="10" fill="${INK}"/><circle cx="34" cy="-2" r="10" fill="${INK}"/><path d="M-66-44L-20-28M66-44L20-28" stroke="${INK}" stroke-width="10" stroke-linecap="round"/></g>
<path d="M-56 48Q0 28 56 48Q52 96 0 96Q-52 96-56 48Z" fill="${INK}"/><path d="M-26 82Q0 66 26 82Q14 95 0 95Q-14 95-26 82Z" fill="#ff7c9c"/>`;

/** A friendly fondue pot of a dragon, with a lid for a hat. */
export const DRAAK = `<path d="M-96-6Q-190-96-196 0Q-172-14-164 14Q-144 0-132 26Q-112 14-92 34ZM96-6Q190-96 196 0Q172-14 164 14Q144 0 132 26Q112 14 92 34Z" fill="#ff5f8a" ${st}/>
<path d="M-120 110Q-146 10-104-50Q-70-104 0-104Q70-104 104-50Q146 10 120 110Q60 132 0 122Q-60 132-120 110Z" fill="#ff9a3d" ${st}/>
<path d="M-70 116Q-84 40 0 36Q84 40 70 116Q0 130-70 116Z" fill="#ffc2d1"/>
<path d="M-108-44Q-80-106 0-106Q80-106 108-44Q104-18 90-30Q80-52 66-34Q58-4 44-30Q30-56 14-40Q2-16-12-42Q-30-60-44-36Q-56-10-68-36Q-82-52-92-28Q-106-20-108-44Z" fill="#8a3b22"/>
<path d="M-62-98Q-50-126 0-126Q50-126 62-98Q0-84-62-98Z" fill="#35d6b5" ${st}/><circle cy="-134" r="12" fill="#ffd23f" ${st}/>
<path d="M-78-92L-104-140L-58-108ZM78-92L104-140L58-108Z" fill="#ffd23f" ${st}/>
<g class="kolos-eyes"><circle cx="-40" cy="-8" r="22" fill="#fff" ${st}/><circle cx="40" cy="-8" r="22" fill="#fff" ${st}/><circle cx="-36" cy="-2" r="10" fill="${INK}"/><circle cx="36" cy="-2" r="10" fill="${INK}"/><path d="M-64-34L-26-42M64-34L26-42" stroke="${INK}" stroke-width="9" stroke-linecap="round"/></g>
<circle cx="-13" cy="30" r="5" fill="${INK}"/><circle cx="13" cy="30" r="5" fill="${INK}"/>
<path d="M-50 50Q0 34 50 50Q46 94 0 94Q-46 94-50 50Z" fill="${INK}"/><path d="M-26 82Q0 60 26 82Q14 92 0 92Q-14 92-26 82Z" fill="#ff4f3d"/><path d="M-36 50L-28 62L-20 48ZM20 48L28 62L36 50Z" fill="#fff"/>`;

/** A thundercloud with puffed cheeks that does not want to cry. Pink when he is himself. */
export const BUI = `<path d="M-112 104Q-166 84-146 34Q-172-22-116-42Q-106-100-50-88Q-10-136 42-100Q100-112 112-50Q166-34 148 26Q172 84 112 104Q60 132 4 116Q-60 132-112 104Z" fill="#ff9cc4" ${st}/>
<path d="M-116-42Q-106-100-50-88Q-10-136 42-100Q100-112 112-50Q92-62 74-46Q40-76 10-50Q-26-78-54-46Q-86-64-116-42Z" fill="#ffe3ef"/>
<path d="M-120 70Q-96 92-70 82M70 86Q98 94 120 70" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="9" stroke-linecap="round"/>
<circle cx="-86" cy="34" r="24" fill="#ff6fa3"/><circle cx="86" cy="34" r="24" fill="#ff6fa3"/>
<g class="kolos-eyes"><circle cx="-38" cy="-8" r="23" fill="#fff" ${st}/><circle cx="38" cy="-8" r="23" fill="#fff" ${st}/><circle cx="-34" cy="-2" r="11" fill="${INK}"/><circle cx="34" cy="-2" r="11" fill="${INK}"/><path d="M-66-32L-20-48M66-32L20-48" stroke="${INK}" stroke-width="10" stroke-linecap="round"/></g>
<path d="M58 14Q74 38 58 42Q42 38 58 14Z" fill="#8fdcff" ${st}/><path d="M-30 64Q-15 46 0 58T30 62" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>`;

export const MOL = `<path d="M-42 48Q-50-42 0-44Q50-42 42 48Q0 58-42 48Z" fill="#84609c" ${st}/><path d="M-26 50Q-30 16 0 14Q30 16 26 50Q0 56-26 50Z" fill="#c9a8dc"/>
<path d="M-40 14Q-66 14-62 34Q-52 44-38 32ZM40 14Q66 14 62 34Q52 44 38 32Z" fill="#ff9db5" ${st}/><path d="M-60 30L-68 36M-54 37L-58 45M60 30L68 36M54 37L58 45" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
<circle cx="-16" cy="-10" r="13" fill="#fff" ${st}/><circle cx="16" cy="-10" r="13" fill="#fff" ${st}/><path d="M-3-10H3" stroke="${INK}" stroke-width="4"/><g class="eyes"><circle cx="-15" cy="-9" r="5" fill="${INK}"/><circle cx="15" cy="-9" r="5" fill="${INK}"/></g>
<ellipse cy="6" rx="11" ry="8" fill="#ff7c9c" ${st}/>${line('M-9 20Q0 28 9 20')}${HATS.mijnlamp}`;

/** Once the best taster of the factory. Grey until he tastes something again. */
const FLORUS = `<path d="M-46 54Q-40 18 0 18Q40 18 46 54Z" fill="#4aa8ff" ${st}/><path d="M-20 54V24L0 34L20 24V54Z" fill="#fff6dc"/><path d="M-20 24L0 34L20 24L12 46L0 36L-12 46Z" fill="#ff4f79" ${st}/>
<path d="M-38-6Q-52-14-44-28Q-34-34-30-24M38-6Q52-14 44-28Q34-34 30-24" fill="#fff6dc" ${st}/><circle cy="-8" r="34" fill="#f5c39c" ${st}/><path d="M-26-32Q-12-58 2-46Q20-60 26-32Q12-42 0-38Q-12-42-26-32Z" fill="#fff6dc" ${st}/>
<g transform="translate(0 -2)"><g class="eyes">${EYES.rond}</g></g><ellipse cy="2" rx="8" ry="6" fill="#ff9d86" ${st}/><path d="M0 8Q-10 4-22 14Q-30 18-32 8Q-28 24-12 21Q-4 20 0 13Q4 20 12 21Q28 24 32 8Q30 18 22 14Q10 4 0 8Z" fill="#fff6dc" ${st}/>
<path d="M50 52V8" stroke="#ffd23f" stroke-width="7" stroke-linecap="round"/><ellipse cx="50" cy="-4" rx="9" ry="13" fill="#ffd23f" ${st}/>`;

/** The machine that sucks up every taste. It is out of order, not bad. */
export const SLURPER = `<path d="M84 40Q150 30 140-30Q134-80 92-70" fill="none" stroke="${INK}" stroke-width="30"/><path d="M84 40Q150 30 140-30Q134-80 92-70" fill="none" stroke="#8fa7ab" stroke-width="21" stroke-dasharray="11 5"/>
<path d="M-96 108V-46Q-96-106-36-106H36Q96-106 96-46V108Q0 130-96 108Z" fill="#7d6bc4" ${st}/><path d="M-96 78Q0 100 96 78V108Q0 130-96 108Z" fill="#4b3f78"/><path d="M-96-42H96" stroke="#ffd23f" stroke-width="10"/>
<path d="M-30-106L-44-140H44L30-106Z" fill="#8fa7ab" ${st}/><circle cx="-82" cy="92" r="7" fill="#ffd23f"/><circle cx="82" cy="92" r="7" fill="#ffd23f"/>
<circle cx="-38" cy="-66" r="21" fill="#fff6dc" ${st}/><circle cx="38" cy="-66" r="21" fill="#fff6dc" ${st}/><g class="eyes"><circle cx="-36" cy="-63" r="9" fill="${INK}"/><circle cx="40" cy="-63" r="9" fill="${INK}"/></g><path d="M-62-94L-22-86M62-94L22-86" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>
<ellipse cy="20" rx="58" ry="48" fill="#ff8fb3" ${st}/><ellipse cy="20" rx="42" ry="34" fill="${INK}"/><path d="M0 20a8 8 0 1 1 11 8a20 20 0 1 1 11-27" fill="none" stroke="#ff8fb3" stroke-width="5" stroke-linecap="round"/>`;

export const PORTRAITS: Record<Exclude<Actor, 'hero'>, string> = {
  spekkie: `<g fill="#ffd9e6" ${st}><rect x="-38" y="-38" width="76" height="82" rx="26"/></g><path d="M-36 8H36" stroke="#fff" stroke-width="16"/><g transform="translate(0 6)"><g class="eyes">${EYES.rond}</g>${MOUTHS.lach}</g>`,
  karamel: `<path d="M-46 54Q-40 18 0 18Q40 18 46 54Z" fill="#7a3b2e" ${st}/><circle cy="-8" r="34" fill="#e0985a" ${st}/><path d="M-36-10Q-42-54 0-52Q42-54 36-10Q22-30 0-30Q-22-30-36-10Z" fill="#7a3b2e" ${st}/><circle cy="-56" r="15" fill="#7a3b2e" ${st}/><g transform="translate(0 4)"><g class="eyes">${EYES.rond}</g>${MOUTHS.lach}</g><circle cx="-15" cy="-5" r="13" fill="none" stroke="#ffd23f" stroke-width="4"/><circle cx="15" cy="-5" r="13" fill="none" stroke="#ffd23f" stroke-width="4"/>`,
  drop: `<path d="M-40 50Q-44-34 0-36Q44-34 40 50Z" fill="#4a3f5c" ${st}/><path d="M-32-24Q-28-54 0-54Q28-54 32-24Z" fill="#2273c9" ${st}/><path d="M-40-22H40" stroke="#ffd23f" stroke-width="7"/><g transform="translate(0 6)"><circle cx="-15" cy="-6" r="11" fill="#fff"/><circle cx="15" cy="-6" r="11" fill="#fff"/>${EYES.slaperig}<path d="M-8 14H8" stroke="#fff" stroke-width="4"/></g>`,
  kolos: KOLOS,
  blijkolos: GLAD_KOLOS,
  vlek: GREY_BLOB,
  gorgel: GORGEL,
  reiger: animalMarkup('reiger'),
  kikker: heroMarkup({ shape: 'kikker', color: 'appel', eyes: 'rond', mouth: 'lach', hat: 'geen', extra: 'geen' }),
  mol: MOL,
  draak: DRAAK,
  bui: BUI,
  poes: poesMarkup(true),
  slaappoes: poesMarkup(false),
  kleurvlek: blobMarkup(),
  huilvlek: blobMarkup(0, false),
  florus: FLORUS,
  slurper: SLURPER,
  schim: `<path d="M-30 10Q-34-44 0-46Q34-44 30 10Z" fill="#1b1230"/><path d="M-42-34Q0-54 42-34Q0-24-42-34ZM-22-38Q-18-66 0-66Q18-66 22-38Z" fill="#1b1230"/><circle cx="-10" cy="-18" r="4" fill="#fff"/><circle cx="10" cy="-18" r="4" fill="#fff"/><path d="M-56 6H42L64 24V36H-60Z" fill="#8f8a94" ${st}/><circle class="wheel" cx="-32" cy="38" r="12"/><circle class="wheel" cx="38" cy="38" r="12"/>`,
};

export const actorMarkup = (who: Actor, hero: Character) => (who === 'hero' ? heroMarkup(hero) : PORTRAITS[who]);

/** The hero with arms, for showing movements. Shoulders are the turning points. Wide bodies need the arms in front. */
export function moverMarkup(body: string, color: string, front = false): string {
  const arm = (side: 1 | -1) => `<g transform="translate(${side * 34} 2) scale(${side} 1)"><g class="arm${side > 0 ? ' other' : ''}"><path d="M0 0L34 26" stroke="${INK}" stroke-width="20" stroke-linecap="round"/><path d="M0 0L34 26" stroke="${color}" stroke-width="12" stroke-linecap="round"/></g></g>`;
  return front ? body + arm(-1) + arm(1) : arm(-1) + arm(1) + body;
}

export function portrait(who: 'karamel' | 'drop' | 'spekkie' | 'florus'): SVGSVGElement {
  return s('svg', { viewBox: '-64 -74 128 132', class: 'portrait', 'aria-hidden': 'true' }, markup(PORTRAITS[who]));
}
