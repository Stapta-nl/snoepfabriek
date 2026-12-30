/** Everything the three new games of world 3 put on screen. Only letters taught up to the room of each game. */

/** What the train toots: T and U take turns. */
export const HORN = 'tuut';

/** Fillings for the bonbon bar. Never add honing: it is the password of the next riddle. */
export const FILLINGS: Record<string, string> = {
  koek: '🍪', kokos: '🥥', noot: '🌰', druif: '🍇', roos: '🌹', hoed: '🎩', oor: '👂', tosti: '🥪', wortel: '🥕', worst: '🌭',
  wolk: '☁️', wafel: '🧇', kiwi: '🥝', water: '💧', sneeuw: '❄️', wol: '🧶', friet: '🍟', taart: '🎂', ijs: '🍦',
};
/** Extra fillings in the Speelhal, from the brewery. */
export const MORE_FILLINGS = ['gras', 'kersen', 'ananas', 'kaas', 'ei', 'sla'];
/** One word to tie each ribbon with. */
export const RIBBONS = ['wow', 'dank', 'hoera', 'haha', 'wow'];

/** Who can be on stage, and which drawing that is. Sorted by first letter, because the first letter chooses. */
export const WHO: Record<string, string> = {
  'mijn kat': 'kat', 'mijn hond': 'hond', 'meneer uil': 'uil', 'meneer mol': 'mol',
  'jouw egel': 'egel', 'jouw eend': 'eend', 'jouw slang': 'slang', 'jouw konijn': 'konijn', 'jouw held': 'held',
  'de kikker': 'kikker', 'de slak': 'slak', 'een gans': 'gans', 'een reiger': 'reiger',
};
/** What they do, with an icon that joins in. */
export const DOES: Record<string, string> = {
  danst: '🎶', rolt: '💫', gilt: '📢', fluit: '🎵', groeit: '✨', stinkt: '🤢', niest: '🤧', toetert: '🎺',
};
/** Where; x and y are the place of the picture next to the actor. */
export const WHERE: Record<string, { icon: string; x: number; y: number; front?: boolean; orbit?: boolean }> = {
  'in het water': { icon: '🌊', x: 0, y: 72, front: true }, 'onder een hoed': { icon: '🎩', x: 0, y: -46, front: true },
  'met een tosti': { icon: '🥪', x: 105, y: 40, front: true }, 'naast de maan': { icon: '🌙', x: 130, y: 20 },
  'tussen de wolken': { icon: '☁️ ☁️', x: 0, y: 60, front: true }, 'rond een taart': { icon: '🎂', x: 0, y: 56, orbit: true },
};
