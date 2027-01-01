import type { Press } from '../core/shift';
import { LEFT, RIGHT } from '../core/typing';

/** Keeps an eye on the two Shift keys, because the browser does not say which one goes with a letter. */
const held = new Set<string>();
let last: string | undefined;
/** Another key was pressed while Shift was down. */
let used = false;
let onTap: ((side: string) => void) | undefined;

function draw(): void {
  document.querySelectorAll('.shift-key').forEach((k) => k.classList.toggle('held', held.has(k.getAttribute('data-k')!)));
}

// Capture: this must be known before a screen reacts.
window.addEventListener('keydown', (e) => {
  if (e.key === 'Shift') {
    last = e.code === 'ShiftRight' ? RIGHT : LEFT;
    if (!e.repeat) used = false;
    held.add(last);
  } else {
    used = true;
    // When two Shifts go up together, Windows tells about one of them only.
    if (!e.shiftKey) held.clear();
  }
  draw();
}, true);
window.addEventListener('keyup', (e) => {
  if (e.key !== 'Shift') return;
  const side = e.code === 'ShiftRight' ? RIGHT : LEFT;
  held.delete(side);
  draw();
  if (!used) onTap?.(side);
}, true);
window.addEventListener('blur', () => { held.clear(); draw(); });

/** Calls `run` when a Shift was pressed and let go by itself. Without `run` it stops. */
export const onShiftTap = (run?: (side: string) => void): void => { onTap = run; };

export function pressOf(e: KeyboardEvent): Press {
  const caps = e.getModifierState('CapsLock');
  // A capital without Shift or Caps Lock comes from a keyboard on a screen or a helper that holds Shift for you.
  const shift = e.shiftKey || (!caps && /^[A-Z]$/.test(e.key));
  return { shift, caps, side: held.size > 1 || !e.shiftKey ? undefined : [...held][0] ?? last };
}
