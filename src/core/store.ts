import { parseProfile, type Profile } from './profile';

const KEY = 'snoepfabriek';

interface Saved { version: 1; sound: boolean; profiles: Profile[] }

function load(): Saved {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as { sound?: unknown; profiles?: unknown };
    const list = Array.isArray(raw.profiles) ? raw.profiles : [];
    return { version: 1, sound: raw.sound !== false, profiles: list.map(parseProfile).filter((p) => p !== null) };
  } catch {
    return { version: 1, sound: true, profiles: [] };
  }
}

const data = load();

/** False when the browser refuses to store (private window, full disk). */
export let canSave = true;

function write(): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
    canSave = true;
  } catch {
    canSave = false;
  }
}

export const store = {
  get profiles(): readonly Profile[] { return data.profiles; },
  get sound(): boolean { return data.sound; },
  set sound(on: boolean) { data.sound = on; write(); },
  save(p: Profile): void {
    p.updatedAt = new Date().toISOString();
    this.put(p);
  },
  /** Stores without touching the date, for imports. */
  put(p: Profile): void {
    const i = data.profiles.findIndex((x) => x.id === p.id);
    if (i < 0) data.profiles.push(p);
    else data.profiles[i] = p;
    write();
  },
  remove(id: string): void {
    data.profiles = data.profiles.filter((p) => p.id !== id);
    write();
  },
};
