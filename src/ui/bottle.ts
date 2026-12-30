import { INGREDIENTS } from '../content/brew';

/** The average colour of the ingredients; unknown ones are ignored. */
export function mix(parts: string[]): string {
  const colors = parts.flatMap((p) => (Object.hasOwn(INGREDIENTS, p) ? [INGREDIENTS[p]!.color] : []));
  if (!colors.length) return '#cfeef0';
  const channel = (i: number) => Math.round(colors.reduce((n, c) => n + parseInt(c.slice(i, i + 2), 16), 0) / colors.length);
  return `rgb(${channel(1)} ${channel(3)} ${channel(5)})`;
}

/** A bottle around 0,0, about 150 high. */
export function bottleMarkup(parts: string[]): string {
  const icons = parts.filter((p) => Object.hasOwn(INGREDIENTS, p)).slice(0, 3).map((p, i) => `<text x="${(i - 1) * 24}" y="34" font-size="20" text-anchor="middle">${INGREDIENTS[p]!.icon}</text>`).join('');
  return `<path d="M-16-72V-38Q-44-24-44 6V58Q-44 74-28 74H28Q44 74 44 58V6Q44-24 16-38V-72Z" fill="${mix(parts)}" stroke="#2a1430" stroke-width="5"/><rect x="-20" y="-84" width="40" height="16" rx="6" fill="#ff4f79" stroke="#2a1430" stroke-width="4"/><rect x="-40" y="10" width="80" height="34" rx="6" fill="#fff6dc"/>${icons}<path d="M-30 0V-4Q-28-18-14-26" stroke="#fff" stroke-opacity=".7" stroke-width="6" fill="none" stroke-linecap="round"/>`;
}
