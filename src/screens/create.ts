import { CHARACTER_OPTIONS, COLORS, DEFAULT_CHARACTER, type Character } from '../content/character';
import { t } from '../content/nl';
import { hatLock } from '../core/achievements';
import { NAME_MAX, newProfile, type Profile } from '../core/profile';
import { store } from '../core/store';
import { show } from '../ui/app';
import { heroSvg } from '../ui/character';
import { h } from '../ui/dom';
import { homeScreen } from './home';
import { mapScreen } from './map';

export function createScreen(existing?: Profile): void {
  const character: Character = { ...(existing?.character ?? DEFAULT_CHARACTER) };
  const parts = Object.keys(CHARACTER_OPTIONS) as (keyof Character)[];
  const lockOf = (part: keyof Character, option: string) => {
    const lock = part === 'hat' ? hatLock(option) : undefined;
    return lock && !existing?.achievements.includes(lock.id) ? lock : undefined;
  };
  const stage = h('div', { class: 'podium' });
  const pickers = h('div', { class: 'pickers' });
  const name = h('input', { id: 'name', maxlength: NAME_MAX, placeholder: t.namePlaceholder, autocomplete: 'off', value: existing?.name, autofocus: true, oninput: () => { error.textContent = ''; } });
  const error = h('p', { class: 'warning', role: 'alert' });

  function draw(): void {
    // Rebuilding would drop keyboard focus, so put it back on the same option.
    const focused = document.activeElement?.getAttribute('data-id');
    stage.replaceChildren(heroSvg(character));
    pickers.replaceChildren(...parts.map((part) => h('fieldset', {}, h('legend', {}, t.parts[part]),
      ...CHARACTER_OPTIONS[part].map((option) => {
        const lock = lockOf(part, option);
        const label = lock ? t.locked(lock.title) : option;
        return h('button', {
          type: 'button', class: `option${part === 'color' ? ' swatch' : ''}`, 'data-id': `${part}-${option}`,
          'aria-pressed': character[part] === option, 'aria-label': label, title: label, 'aria-disabled': !!lock,
          style: part === 'color' ? `background:${COLORS[option]}` : undefined,
          onclick: () => { if (!lock) { character[part] = option; draw(); } },
        }, part !== 'color' && heroSvg({ ...character, [part]: option }), lock && h('span', { class: 'lock' }, '🔒'));
      }))));
    if (focused) pickers.querySelector<HTMLElement>(`[data-id="${focused}"]`)?.focus();
  }

  function shuffle(): void {
    for (const part of parts) {
      const options = CHARACTER_OPTIONS[part].filter((o) => !lockOf(part, o));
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
  show(h('main', { class: 'screen create' }, h('h1', {}, existing ? t.edit : t.create),
    h('form', { onsubmit: submit },
      h('div', { class: 'create-left' }, stage, h('button', { type: 'button', class: 'btn', onclick: shuffle }, t.shuffle),
        h('label', { for: 'name' }, t.name), name, error,
        h('button', { class: 'btn primary large' }, existing ? t.save : t.begin),
        h('button', { type: 'button', class: 'btn quiet', onclick: () => (existing ? mapScreen(existing) : homeScreen()) }, t.back)),
      pickers)));
}
