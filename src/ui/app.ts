interface ScreenHooks { onKey?(e: KeyboardEvent): void; onLeave?(): void }

const root = document.getElementById('app')!;
let current: ScreenHooks = {};

/** Replaces the whole screen. Only the visible screen receives key presses. */
export function show(el: HTMLElement, hooks: ScreenHooks = {}): void {
  current.onLeave?.();
  current = hooks;
  root.replaceChildren(el);
  el.querySelector<HTMLElement>('[autofocus]')?.focus();
}

window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
  current.onKey?.(e);
});
