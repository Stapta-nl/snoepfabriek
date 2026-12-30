import { s } from '../ui/dom';

export function floatText(field: SVGElement, text: string, x: number, y: number): void {
  const el = s('text', { x: Math.min(840, Math.max(160, x)), y: Math.max(80, y), class: 'float-text', 'font-size': 50 }, text);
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
