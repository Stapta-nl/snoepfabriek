import { s, set } from '../ui/dom';
import { H, W } from './types';

/** The part of the field that can be seen. */
export interface View { left: number; top: number; right: number; bottom: number; middle: number }

/**
 * Zooms in on the part of the field that matters, for a small screen. The part grows to the shape of the
 * screen, so there are never empty bars: `up` is how much of the extra height goes above it.
 */
export function zoom(el: SVGElement, aspect: number | undefined, x: number, y: number, w: number, h: number, up = 0.5): View {
  if (!aspect) [x, y, w, h] = [0, 0, W, H];
  else if (w / h > aspect) { const more = w / aspect - h; y -= more * up; h += more; }
  else { const more = h * aspect - w; x -= more / 2; w += more; }
  set(el, { viewBox: [x, y, w, h].join(' ') });
  return { left: x, top: y, right: x + w, bottom: y + h, middle: x + w / 2 };
}

/** Lets a set (see `behind`) reach the edges of the view; `floor` is the height of its floor. */
export function cover(set_: Element, floor: number, small?: View): void {
  // Below the floor there is only ground, so that may stop earlier.
  const scale = small ? Math.max(1.3, (floor - small.top) / 430, Math.min(2, (small.bottom - floor) / 130)) : 1.3;
  set(set_, { transform: small ? `translate(${small.middle - 500 * scale} ${floor + 3 - 430 * scale}) scale(${scale})` : `translate(-150 ${floor - 556}) scale(1.3)` });
}

/** Text that takes a second line when it is wider than `width`. */
export function say(el: SVGTextElement, text: string, width = Infinity): void {
  el.setAttribute('data-text', text);
  const size = Number(el.getAttribute('font-size'));
  if (text.length * size * 0.5 <= width) { el.textContent = text; return; }
  const words = text.split(' ');
  let first = words.shift()!;
  while (words.length && first.length < text.length / 2 - 2) first += ` ${words.shift()}`;
  const x = el.getAttribute('x')!;
  el.replaceChildren(s('tspan', { x }, `${first} `), s('tspan', { x, dy: size * 1.1 }, words.join(' ')));
}
/** Makes a text smaller until it fits; for words that nobody knows beforehand. It has to be on the page. */
export function fitText(el: SVGTextElement, width: number): void {
  const now = el.isConnected ? el.getComputedTextLength() : 0;
  if (now > width) el.setAttribute('font-size', String((Number(el.getAttribute('font-size')) * width) / now));
}
/** The same text again, after the place or the width has changed. */
export const sayAgain = (el: SVGTextElement, width?: number): void => say(el, el.getAttribute('data-text') ?? el.textContent!, width);

export function floatText(field: SVGElement, text: string, x: number, y: number): void {
  const [left, top, width] = field.getAttribute('viewBox')!.split(' ').map(Number) as [number, number, number];
  const half = Math.min(width / 2, 160);
  // Long messages get smaller on a narrow field, and move away from the edge.
  const size = Math.min(50, width / (text.length * 0.62));
  const edge = Math.max(half, width < W ? text.length * size * 0.31 : 0);
  const el = s('text', { x: Math.min(left + width - edge, Math.max(left + edge, x)), y: Math.max(top + 80, y), class: 'float-text', 'font-size': size }, text);
  field.append(el);
  setTimeout(() => el.remove(), 900);
}

export function hearts(count: number, x: number, y: number) {
  const row = Array.from({ length: count }, (_, i) =>
    s('path', { class: 'heart', transform: `translate(${x + i * 40} ${y})`, d: 'M0 12C-26-6-12-22 0-9C12-22 26-6 0 12Z' }));
  return { el: s('g', {}, ...row), update: (left: number) => row.forEach((r, i) => r.classList.toggle('empty', i >= left)) };
}

/** Restarts a one-off CSS animation. */
export function jolt(node: Element, cls: string): void {
  node.classList.remove(cls);
  void node.getBoundingClientRect();
  node.classList.add(cls);
}

export const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]!;
export const shuffled = <T>(list: readonly T[]): T[] => list.map((x) => [Math.random(), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
export const moveTo = (node: SVGElement, x: number, y: number, extra = ''): void => { node.style.transform = `translate(${x}px,${y}px)${extra}`; };
