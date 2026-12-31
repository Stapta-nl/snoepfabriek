import { fingerFor, ROWS, type Finger } from '../core/typing';
import { jolt } from '../games/fx';
import { h, s } from './dom';

const HANDS: [Finger, number, number, number][] = [
  ['lp', 6, 46, 40], ['lr', 32, 20, 66], ['lm', 58, 8, 78], ['li', 84, 22, 64],
];

function hand(right: boolean): SVGSVGElement {
  const fingers = HANDS.map(([f, x, y, len]) =>
    s('rect', { x, y, width: 22, height: len, rx: 11, 'data-f': right ? f.replace('l', 'r') : f }));
  const g = s('g', right ? { transform: 'translate(150 0) scale(-1 1)' } : {}, ...fingers,
    s('rect', { x: 112, y: 88, width: 22, height: 50, rx: 11, transform: 'rotate(38 123 113)', 'data-f': 'th' }),
    s('rect', { x: 6, y: 78, width: 100, height: 58, rx: 24 }));
  return s('svg', { viewBox: '0 0 150 140', class: 'hand', 'aria-hidden': 'true' }, g);
}

/**
 * On-screen keyboard with coloured finger zones; it lights up the key and finger to use, and every key can be
 * tapped. Hiding it hides the help: on a touch screen the keys themselves stay, because there is no other way to type.
 */
export class Keyboard {
  readonly el: HTMLElement;
  private helpTimer = 0;
  private hintTimer = 0;

  /** `tap` gets each key that is tapped or clicked. `erase`: with a Backspace key, for riddles. */
  constructor(known: string, private visible: boolean, tap: (ch: string) => void, erase = false) {
    const key = (ch: string) => h('span', {
      class: `key${known.includes(ch) || ch === ' ' ? '' : ' unknown'}${/[a-z ]/.test(ch) ? '' : ' mark-key'}${'fj'.includes(ch) ? ' bump' : ''}${ch === ' ' ? ' space' : ''}`,
      'data-k': ch, 'data-f': fingerFor(ch),
    }, ch.trim().toUpperCase());
    this.el = h('div', { class: 'keyboard', 'aria-hidden': 'true' }, hand(false),
      h('div', { class: 'keys' }, ...ROWS.map((r, i) => h('div', { class: 'keyrow' }, ...[...r].map(key), erase && i === ROWS.length - 1 && h('span', { class: 'key erase', 'data-k': 'Backspace' }, '⌫'))),
        // On a phone on its side each thumb has a space bar; elsewhere the second one is hidden.
        h('div', { class: 'keyrow' }, key(' '), key(' '))),
      hand(true));
    this.el.classList.toggle('hidden', !visible);
    this.el.classList.toggle('riddle', erase);
    // At the first touch, not after it, so that two thumbs can take turns quickly. Every finger has its own event.
    this.el.addEventListener('pointerdown', (e) => {
      const k = (e.target as Element).closest('.key');
      if (!k || e.button) return;
      // Nothing else may come of it: no focus, no click.
      e.preventDefault();
      jolt(k, 'tapped');
      tap(k.getAttribute('data-k')!);
    });
    // Also against zooming, scrolling and the long-press menu.
    this.el.addEventListener('touchstart', (e) => { if (e.cancelable && (e.target as Element).closest('.key')) e.preventDefault(); }, { passive: false });
    this.el.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  /** Lights up the key and finger (or several keys to choose from), after `delay` ms when the player should first try to remember. */
  show(ch: string, delay = 0): void {
    clearTimeout(this.hintTimer);
    this.el.querySelectorAll('.active').forEach((n) => n.classList.remove('active'));
    if (!ch) return;
    if (delay) { this.hintTimer = window.setTimeout(() => this.show(ch), delay); return; }
    for (const c of ch) {
      this.el.querySelectorAll(`[data-k="${c}"]`).forEach((n) => n.classList.add('active'));
      this.el.querySelectorAll(`.hand [data-f="${fingerFor(c)}"]`).forEach((n) => n.classList.add('active'));
    }
  }

  miss(ch: string): void {
    const k = this.el.querySelector(`[data-k="${CSS.escape(ch)}"]`);
    k?.classList.add('wrong');
    setTimeout(() => k?.classList.remove('wrong'), 250);
    if (this.visible) return;
    // Hidden keyboard: give a short reminder after a mistake.
    this.el.classList.remove('hidden');
    clearTimeout(this.helpTimer);
    this.helpTimer = window.setTimeout(() => this.el.classList.add('hidden'), 1800);
  }
}
