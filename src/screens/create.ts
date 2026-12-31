import { CHARACTER_OPTIONS, COLORS, DEFAULT_CHARACTER, type Character } from '../content/character';
import { t } from '../content/nl';
import { levelOf } from '../core/level';
import { lockOf, markSeen, newParts, partId, partName, type Lock, type Part } from '../core/parts';
import { NAME_MAX, newProfile, type Profile } from '../core/profile';
import { store } from '../core/store';
import { show } from '../ui/app';
import { heroSvg } from '../ui/character';
import { h } from '../ui/dom';
import { touch } from '../ui/touch';
import { homeScreen } from './home';
import { mapScreen } from './map';

export function createScreen(existing?: Profile): void {
  const character: Character = { ...(existing?.character ?? DEFAULT_CHARACTER) };
  const parts = Object.keys(CHARACTER_OPTIONS) as (keyof Character)[];
  // The marks stay during this visit; on the way in they are gone at once.
  const fresh = existing ? newParts(existing) : [];
  if (existing) { markSeen(existing); store.save(existing); }
  const isNew = (part: Part) => fresh.some((x) => partId(x) === partId(part));
  const tip = fresh.length ? t.newForYou(fresh.map(partName).join(', ')) : t.heroHelp;
  const hint = h('p', { class: 'hero-hint', role: 'status' }, tip);
  const howTo = (called: string, lock: Lock) => {
    const name = called.replace(/^ij|^./, (start) => start.toUpperCase());
    return 'level' in lock ? t.lockedLevel(name, lock.level) : t.lockedPrize(name, lock.prize.title, lock.prize.text);
  };
  const stage = h('div', { class: 'podium' });
  const pickers = h('div', { class: 'pickers', onkeydown: (e: KeyboardEvent) => walk(e) });
  const name = h('input', { id: 'name', maxlength: NAME_MAX, placeholder: t.namePlaceholder, autocomplete: 'off', enterkeyhint: 'done', value: existing?.name, autofocus: !existing && !touch.on, oninput: () => { error.textContent = ''; } });
  const error = h('p', { class: 'warning', role: 'alert' });

  function draw(): void {
    // Rebuilding would drop keyboard focus, so put it back on the same option.
    const focused = document.activeElement?.getAttribute('data-id');
    stage.replaceChildren(heroSvg(character));
    pickers.replaceChildren(...parts.map((part) => h('fieldset', { class: `pick-${part}` }, h('legend', {}, t.parts[part]),
      ...CHARACTER_OPTIONS[part].map((option) => {
        const lock = lockOf({ kind: part, option }, existing);
        const mark = isNew({ kind: part, option });
        const called = partName({ kind: part, option });
        const chosen = character[part] === option;
        const describe = () => { hint.textContent = lock ? howTo(called, lock) : tip; };
        return h('button', {
          type: 'button', class: `option${part === 'color' ? ' swatch' : ''}`, 'data-id': partId({ kind: part, option }),
          // Tab goes from group to group, the arrow keys go through the options.
          tabindex: chosen ? 0 : -1, autofocus: !!existing && part === 'shape' && chosen,
          'aria-pressed': String(chosen), 'aria-label': lock ? t.lockShort(called) : mark ? `${called}, ${t.newMark}` : called, title: called, 'aria-disabled': !!lock && 'true',
          onfocus: describe, onmouseenter: describe,
          style: part === 'color' ? `background:${COLORS[option]}` : undefined,
          onclick: () => { describe(); if (!lock) { character[part] = option; draw(); } },
        }, part !== 'color' && heroSvg({ ...character, [part]: option }), mark && h('span', { class: 'new-mark' }, t.newMark),
        lock && h('span', { class: 'lock' }, 'level' in lock ? t.lockLevel(lock.level) : t.lockPrize));
      }))));
    if (focused) pickers.querySelector<HTMLElement>(`[data-id="${focused}"]`)?.focus();
  }

  /** Arrow keys: to the next option, or to the nearest one in the row above or below. */
  function walk(e: KeyboardEvent): void {
    const all = [...pickers.querySelectorAll<HTMLElement>('.option')], i = all.indexOf(e.target as HTMLElement);
    if (i < 0 || !e.key.startsWith('Arrow')) return;
    e.preventDefault();
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') return all[i + (e.key === 'ArrowLeft' ? -1 : 1)]?.focus();
    const middle = (el: HTMLElement) => { const r = el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] as const; };
    const [x, y] = middle(all[i]!), way = e.key === 'ArrowUp' ? -1 : 1;
    const score = (el: HTMLElement) => { const [ex, ey] = middle(el); return (ey - y) * way * 100 + Math.abs(ex - x); };
    all.filter((el) => (middle(el)[1] - y) * way > 20).sort((a, b) => score(a) - score(b))[0]?.focus();
  }

  function shuffle(): void {
    for (const part of parts) {
      const options = CHARACTER_OPTIONS[part].filter((option) => !lockOf({ kind: part, option }, existing));
      character[part] = options[Math.floor(Math.random() * options.length)]!;
    }
    draw();
  }

  function submit(e: Event): void {
    e.preventDefault();
    if (!name.value.trim()) { error.textContent = t.needName; name.focus(); return; }
    const p = existing ?? newProfile(name.value, character);
    p.name = name.value.trim();
    p.character = character;
    store.save(p);
    mapScreen(p);
  }

  draw();
  show(h('main', { class: 'screen create' }, h('h1', {}, existing ? t.edit : t.create,
    existing && h('span', { class: 'hero-level' }, t.level(levelOf(existing.sweets).level))),
    h('form', { onsubmit: submit },
      h('div', { class: 'create-left' }, h('div', { class: 'hero-stage' }, stage, hint), h('button', { type: 'button', class: 'btn', onclick: shuffle }, t.shuffle),
        h('label', { for: 'name' }, t.name), name, error,
        h('button', { class: 'btn primary large' }, existing ? t.save : t.begin),
        h('button', { type: 'button', class: 'btn quiet', onclick: () => (existing ? mapScreen(existing) : homeScreen()) }, t.back)),
      pickers)));
}
