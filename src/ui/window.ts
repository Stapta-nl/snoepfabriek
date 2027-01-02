import { t } from '../content/nl';
import { h, s } from './dom';

/** The screens are drawn for a window between these heights, and at least this wide. style.css is tighter below ROOMY. */
const WIDE = 1280, TIGHT = 720, ROOMY = 860;
/** Smaller than this, text is hard to read: then a page scrolls. */
const LEAST = 0.8, MOST = 3;

/** How much larger or smaller everything is drawn, so that it fills the window. `tapping`: keys never get smaller than a finger needs. */
export function scaleFor(width: number, height: number, tapping: boolean): number {
  // Phones have a layout of their own; the same sizes are in style.css.
  if (width <= 640 || (height <= 500 && width <= 1000)) return 1;
  const larger = Math.min(width / WIDE, height / ROOMY), smaller = Math.min(width / WIDE, height / TIGHT);
  return larger > 1 ? Math.min(larger, MOST) : Math.max(Math.min(smaller, 1), tapping ? 1 : LEAST);
}

/** Keeps the size right while the window changes. */
export function fitWindow(): void {
  const page = document.documentElement;
  if (!CSS.supports('zoom', '2')) return;
  const fit = () => page.style.setProperty('--zoom', String(scaleFor(innerWidth, innerHeight, matchMedia('(pointer: coarse)').matches)));
  fit();
  window.addEventListener('resize', fit);
}

const label = (): string => (document.fullscreenElement ? t.fullscreen.leave : t.fullscreen.enter);

/** Calls `run` when full screen ends, also by Escape: the browser keeps that key for itself. Returns how to stop. */
export function onLeaveFullscreen(run: () => void): () => void {
  const changed = () => { if (!document.fullscreenElement) run(); };
  document.addEventListener('fullscreenchange', changed);
  return () => document.removeEventListener('fullscreenchange', changed);
}

/** Full screen on and off. Nothing where the browser cannot do it, such as an iPhone. `words`: with the text next to the picture. */
export function fullscreenButton(cls = 'btn', { words = false, tab = true } = {}): HTMLElement | false {
  if (!document.fullscreenEnabled) return false;
  return h('button', {
    class: `${cls} fullscreen`, 'aria-label': label(), title: label(), tabindex: tab ? undefined : -1,
    // The focus stays where it was, so that the space bar keeps playing.
    onmousedown: (e: Event) => e.preventDefault(),
    onclick: () => void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}),
  }, s('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' },
    s('path', { class: 'enter', d: 'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6' }), s('path', { class: 'leave', d: 'M9 3v6H3M21 9h-6V3M15 21v-6h6M3 15h6v6' })),
  words && h('span', {}, label()));
}

/** Buttons that are on the screen change along, however full screen began or ended. */
export function watchFullscreen(): void {
  document.addEventListener('fullscreenchange', () => document.querySelectorAll('.fullscreen').forEach((b) => {
    b.setAttribute('aria-label', label());
    b.setAttribute('title', label());
    const words = b.querySelector('span');
    if (words) words.textContent = label();
  }));
}
