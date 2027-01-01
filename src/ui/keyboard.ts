import { fingerFor, isCapital, isShift, LEFT, RIGHT, ROWS, shiftFor, type Finger } from '../core/typing';
import { jolt } from '../games/fx';
import { h, s } from './dom';
import { touch } from './touch';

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
      class: `key${known.includes(ch) || ch === ' ' ? '' : ' unknown'}${isShift(ch) ? ' shift-key' : /[a-z ]/.test(ch) ? '' : ' mark-key'}${'fj'.includes(ch) ? ' bump' : ''}${ch === ' ' ? ' space' : ''}`,
      'data-k': ch, 'data-f': fingerFor(ch),
    }, isShift(ch) ? '⇧' : ch.trim().toUpperCase());
    // From the first room with capitals on. At the end of the row, because CSS counts the other keys; it puts them in place.
    const shifts = [LEFT, RIGHT].some((x) => known.includes(x));
    this.el = h('div', { class: 'keyboard', 'aria-hidden': 'true' }, hand(false),
      h('div', { class: 'keys' }, ...ROWS.map((r, i) => h('div', { class: 'keyrow' }, ...[...r].map(key), shifts && i === ROWS.length - 1 && key(LEFT), shifts && i === ROWS.length - 1 && key(RIGHT), erase && i === ROWS.length - 1 && h('span', { class: 'key erase', 'data-k': 'Backspace' }, '⌫'))),
        // On a phone on its side each thumb has a space bar; elsewhere the second one is hidden.
        h('div', { class: 'keyrow' }, key(' '), key(' '), shifts && key(LEFT))),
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
    // A capital is two keys at the same time. A tap on any Shift will do.
    const keys = [...ch].flatMap((c) => (isCapital(c) ? [c.toLowerCase(), ...(touch.on ? [LEFT, RIGHT] : [shiftFor(c)])] : [c]));
    for (const c of keys) {
      this.el.querySelectorAll(`[data-k="${c}"]`).forEach((n) => n.classList.add('active'));
      this.el.querySelectorAll(`.hand [data-f="${fingerFor(c)}"]`).forEach((n) => n.classList.add('active'));
    }
  }

  /** Shift was tapped and goes with the next letter. */
  arm(on: boolean): void { this.el.querySelectorAll('.shift-key').forEach((k) => k.classList.toggle('held', on)); }

  miss(ch: string): void {
    const k = this.el.querySelector(`[data-k="${CSS.escape(ch)}"]`);
    k?.classList.add('wrong');
    setTimeout(() => k?.classList.remove('wrong'), 250);
    this.remind();
  }

  /** A hidden keyboard comes back for a moment, after a mistake or a forgotten Shift. */
  remind(): void {
    if (this.visible) return;
    this.el.classList.remove('hidden');
    clearTimeout(this.helpTimer);
    this.helpTimer = window.setTimeout(() => this.el.classList.add('hidden'), 1800);
  }
}
