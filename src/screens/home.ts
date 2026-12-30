import { DEFAULT_CHARACTER } from '../content/character';
import { t } from '../content/nl';
import { STAGES } from '../content/worlds';
import { importProfile, type Profile } from '../core/profile';
import { canSave, store } from '../core/store';
import { show } from '../ui/app';
import { heroSvg } from '../ui/character';
import { h, modal } from '../ui/dom';
import { createScreen } from './create';
import { mapScreen } from './map';

export const totalStars = (p: Profile) => STAGES.reduce((n, s) => n + (p.stages[s.id]?.stars ?? 0), 0);
const day = (iso: string) => new Date(iso).toLocaleString('nl-NL', { dateStyle: 'medium', timeStyle: 'short' });

async function load(input: HTMLInputElement): Promise<void> {
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  const p = importProfile(await file.text());
  if (!p) { modal(t.badFile, [], [{ label: t.ok, primary: true }]); return; }
  const accept = () => { store.put(p); homeScreen(); };
  const old = store.profiles.find((x) => x.id === p.id);
  if (!old) return accept();
  modal(t.load, [h('p', {}, t.replaceAsk(old.name, day(old.updatedAt), day(p.updatedAt)))],
    [{ label: t.cancel }, { label: t.replace, primary: true, run: accept }]);
}

export function homeScreen(): void {
  const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: () => void load(file) });
  show(h('main', { class: 'screen home' },
    h('header', { class: 'logo' }, h('h1', {}, t.title), h('p', {}, t.subtitle)),
    h('h2', {}, t.who),
    h('div', { class: 'players' },
      ...store.profiles.map((p, i) => h('button', { class: 'player', autofocus: i === 0, onclick: () => mapScreen(p) },
        heroSvg(p.character), h('strong', {}, p.name), h('span', {}, `★ ${totalStars(p)}`))),
      h('button', { class: 'player new', autofocus: !store.profiles.length, onclick: () => createScreen() },
        heroSvg({ ...DEFAULT_CHARACTER, color: 'munt', eyes: 'blij' }), h('strong', {}, t.newPlayer), h('span', {}, '+'))),
    h('button', { class: 'btn quiet', onclick: () => file.click() }, t.load), file,
    !canSave && h('p', { class: 'warning' }, t.cantSave),
    h('p', { class: 'small' }, `${t.version} ${__APP_VERSION__}`)));
}
