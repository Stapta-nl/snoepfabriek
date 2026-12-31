import { t } from '../content/nl';

/**
 * Are we tapping or typing? The last thing that was used decides, so a touch-screen laptop and a tablet
 * with a keyboard both work. The class on the page is for style.css; texts ask `touch.on`.
 */
let on = matchMedia('(pointer: coarse)').matches;
let tipShown = false;

const apply = (value: boolean): void => { on = value; document.documentElement.classList.toggle('touch', on); };
apply(on);

// Capture: the class must be right before a screen reacts.
window.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') apply(true); }, true);
window.addEventListener('keydown', (e) => {
  // The phone's own keyboard, in the name field, is not a real one.
  if (on && (e.key.length === 1 || e.key === 'Backspace') && !(e.target as Element).closest?.('input')) apply(false);
}, true);

export const touch = {
  get on(): boolean { return on; },
  /** What to do in a room, in words that fit. */
  goal: (text: string): string => (on ? t.touch.goal(text) : text),
  /** The honest tip about loose keyboards: true once per visit, and only for who taps. */
  tipDue(): boolean {
    if (!on || tipShown) return false;
    return tipShown = true;
  },
};
