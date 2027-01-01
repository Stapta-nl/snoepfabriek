import { EVERYTHING } from '../content/brew';

/** The mixed colour of the ingredients, always bright: grey and brown are what the thief left behind. */
export function mix(parts: string[]): string {
  const colors = parts.flatMap((p) => (Object.hasOwn(EVERYTHING, p) ? [EVERYTHING[p]!.color] : []));
  if (!colors.length) return '#cfeef0';
  let x = 0, y = 0;
  for (const c of colors) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as [number, number, number];
    x += r - (g + b) / 2;
    y += (Math.sqrt(3) / 2) * (g - b);
  }
  return `hsl(${Math.round((Math.atan2(y, x) * 180) / Math.PI + 360) % 360} 78% 62%)`;
}

/** A bright colour that belongs to a text. */
export const letterColor = (text: string): string => `hsl(${[...text].reduce((n, c) => (n * 31 + c.codePointAt(0)!) % 360, 7)} 82% 62%)`;

/** A bottle around 0,0, about 150 high. */
export function bottleMarkup(parts: string[]): string {
  const icons = parts.filter((p) => Object.hasOwn(EVERYTHING, p)).slice(0, 3).map((p, i) => `<text x="${(i - 1) * 24}" y="34" font-size="20" text-anchor="middle">${EVERYTHING[p]!.icon}</text>`).join('');
  return `<path d="M-16-72V-38Q-44-24-44 6V58Q-44 74-28 74H28Q44 74 44 58V6Q44-24 16-38V-72Z" fill="${mix(parts)}" stroke="#2a1430" stroke-width="5"/><rect x="-20" y="-84" width="40" height="16" rx="6" fill="#ff4f79" stroke="#2a1430" stroke-width="4"/><rect x="-40" y="10" width="80" height="34" rx="6" fill="#fff6dc"/>${icons}<path d="M-30 0V-4Q-28-18-14-26" stroke="#fff" stroke-opacity=".7" stroke-width="6" fill="none" stroke-linecap="round"/>`;
}
