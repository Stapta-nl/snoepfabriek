import { COLORS, type Character } from '../content/character';
import type { Actor } from '../content/story';
import { markup, s } from './dom';

const INK = '#2a1430';

const SHAPES: Record<string, string> = {
  winegum: '<path class="b" d="M-40 44Q-46-44 0-46Q46-44 40 44Q0 56-40 44Z"/>',
  spekje: '<rect class="b" x="-42" y="-42" width="84" height="92" rx="24"/><path d="M-42 26Q0 40 42 26" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="10"/>',
  beer: '<circle class="b" cx="-28" cy="-38" r="15"/><circle class="b" cx="28" cy="-38" r="15"/><path class="b" d="M-40-6Q-40-46 0-46Q40-46 40-6Q48 48 0 50Q-48 48-40-6Z"/><ellipse cy="32" rx="22" ry="13" fill="#fff" fill-opacity=".3"/>',
  ster: '<path class="b" stroke-width="16" d="M0-46L14-15L46-10L22 12L29 44L0 28L-29 44L-22 12L-46-10L-14-15Z"/>',
  lolly: '<path d="M0 40V56" stroke="#fff" stroke-width="10"/><circle class="b" r="46"/><path d="M0 0a10 10 0 1 1 14 10a26 26 0 1 1 14-34a40 40 0 0 1 8 32" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="8" stroke-linecap="round"/>',
  boon: '<path class="b" d="M-34-28Q-14-56 18-42Q48-26 40 14Q32 52-4 50Q-40 46-36 18Q-28 0-36-10Q-40-20-34-28Z"/>',
};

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
  kroon: `<path d="M-28-38L-32-68L-14-54L0-76L14-54L32-68L28-38Z" fill="#ffd23f" ${st}/><circle cy="-49" r="5" fill="#ff4f79"/>`,
};

/** Hero markup, centred on 0,0 and roughly 100 units high. */
export function heroMarkup(c: Character): string {
  const shine = '<path d="M-24-18Q-24-32-12-34" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="6" stroke-linecap="round"/>';
  return `<g fill="${COLORS[c.color]}" class="hero-body"><ellipse cx="-18" cy="52" rx="13" ry="8" fill="${INK}"/><ellipse cx="18" cy="52" rx="13" ry="8" fill="${INK}"/>${SHAPES[c.shape]}</g>` +
    shine + `<g transform="translate(0 6)"><g class="eyes">${EYES[c.eyes]}</g>${MOUTHS[c.mouth]}</g><g transform="translate(0 2)">${HATS[c.hat]}</g>`;
}

export function heroSvg(c: Character, cls = 'hero'): SVGSVGElement {
  return s('svg', { viewBox: '-62 -96 124 162', class: cls, 'aria-hidden': 'true' }, markup(heroMarkup(c)));
}

export const GREY_BLOB = `<path d="M-34 24Q-44-8-20-22Q-6-40 14-26Q42-22 36 6Q46 28 18 28Q4 38-10 28Z" fill="#8f8a94" ${st}/>${line('M-22-14L-8-8M22-14L8-8')}<circle cx="-12" r="5" fill="#fff"/><circle cx="12" r="5" fill="#fff"/>${line('M-10 16Q0 9 10 16')}`;

export const KOLOS = `<path d="M-120 110Q-150 20-104-40Q-90-124 0-124Q90-124 104-40Q150 20 120 110Q60 132 0 122Q-60 132-120 110Z" fill="#ff8fb3" ${st}/>
<path d="M-128 20Q-176 30-168 84Q-140 96-118 66ZM128 20Q176 30 168 84Q140 96 118 66Z" fill="#ff8fb3" ${st}/>
<path d="M-84 90Q-40 66 10 96T92 84" fill="none" stroke="#8f8a94" stroke-width="16" stroke-linecap="round"/>
<circle cx="-66" cy="-66" r="16" fill="#8f8a94"/><circle cx="76" cy="-4" r="20" fill="#8f8a94"/><path d="M-76-20Q-76-70-40-92" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="12" stroke-linecap="round"/>
<g class="kolos-eyes"><circle cx="-36" cy="-24" r="22" fill="#fff" ${st}/><circle cx="36" cy="-24" r="22" fill="#fff" ${st}/><circle cx="-32" cy="-18" r="9" fill="${INK}"/><circle cx="32" cy="-18" r="9" fill="${INK}"/><path d="M-66-60L-18-42M66-60L18-42" stroke="${INK}" stroke-width="10" stroke-linecap="round"/></g>
<path d="M-50 30Q0 6 50 30Q44 64 0 62Q-44 64-50 30Z" fill="${INK}"/><path d="M-34 24L-24 42L-14 20ZM14 20L24 42L34 24Z" fill="#fff"/>`;

const PORTRAITS: Record<Exclude<Actor, 'hero'>, string> = {
  spekkie: `<g fill="#ffd9e6" ${st}><rect x="-38" y="-38" width="76" height="82" rx="26"/></g><path d="M-36 8H36" stroke="#fff" stroke-width="16"/><g transform="translate(0 6)"><g class="eyes">${EYES.rond}</g>${MOUTHS.lach}</g>`,
  karamel: `<path d="M-46 54Q-40 18 0 18Q40 18 46 54Z" fill="#7a3b2e" ${st}/><circle cy="-8" r="34" fill="#e0985a" ${st}/><path d="M-36-10Q-42-54 0-52Q42-54 36-10Q22-30 0-30Q-22-30-36-10Z" fill="#7a3b2e" ${st}/><circle cy="-56" r="15" fill="#7a3b2e" ${st}/><g transform="translate(0 4)"><g class="eyes">${EYES.rond}</g>${MOUTHS.lach}</g><circle cx="-15" cy="-5" r="13" fill="none" stroke="#ffd23f" stroke-width="4"/><circle cx="15" cy="-5" r="13" fill="none" stroke="#ffd23f" stroke-width="4"/>`,
  drop: `<path d="M-40 50Q-44-34 0-36Q44-34 40 50Z" fill="#4a3f5c" ${st}/><path d="M-32-24Q-28-54 0-54Q28-54 32-24Z" fill="#2273c9" ${st}/><path d="M-40-22H40" stroke="#ffd23f" stroke-width="7"/><g transform="translate(0 6)"><circle cx="-15" cy="-6" r="11" fill="#fff"/><circle cx="15" cy="-6" r="11" fill="#fff"/>${EYES.slaperig}<path d="M-8 14H8" stroke="#fff" stroke-width="4"/></g>`,
  kolos: KOLOS,
  vlek: GREY_BLOB,
  schim: `<path d="M-30 10Q-34-44 0-46Q34-44 30 10Z" fill="#1b1230"/><path d="M-42-34Q0-54 42-34Q0-24-42-34ZM-22-38Q-18-66 0-66Q18-66 22-38Z" fill="#1b1230"/><circle cx="-10" cy="-18" r="4" fill="#fff"/><circle cx="10" cy="-18" r="4" fill="#fff"/><path d="M-56 6H42L64 24V36H-60Z" fill="#8f8a94" ${st}/><circle class="wheel" cx="-32" cy="38" r="12"/><circle class="wheel" cx="38" cy="38" r="12"/>`,
};

export const actorMarkup = (who: Actor, hero: Character) => (who === 'hero' ? heroMarkup(hero) : PORTRAITS[who]);

/** The hero with arms, for showing movements. Shoulders are the turning points. */
export function moverMarkup(body: string, color: string): string {
  const arm = (side: 1 | -1) => `<g transform="translate(${side * 34} 2) scale(${side} 1)"><g class="arm"><path d="M0 0L34 26" stroke="${INK}" stroke-width="20" stroke-linecap="round"/><path d="M0 0L34 26" stroke="${color}" stroke-width="12" stroke-linecap="round"/></g></g>`;
  return arm(-1) + arm(1) + body;
}

export function portrait(who: 'karamel' | 'drop' | 'spekkie'): SVGSVGElement {
  return s('svg', { viewBox: '-64 -74 128 132', class: 'portrait', 'aria-hidden': 'true' }, markup(PORTRAITS[who]));
}
