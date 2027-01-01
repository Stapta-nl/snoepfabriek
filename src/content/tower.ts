import type { Actor } from './story';
import { DOES, WHERE } from './volcano';

/**
 * Names and sentences of world 6. Names never start with P, Q or Z, and with an A only in the room of the right Shift:
 * those letters are for the little finger next to the one on Shift. Never use the names of children you know: this is public.
 */
/** Left Shift. */
export const LEFT_NAMES = ['Noor', 'Nina', 'Mees', 'Milo', 'Mo', 'Jip', 'Jet', 'Joep', 'Juul', 'Kees', 'Kim', 'Koen', 'Kyra', 'Luuk', 'Lex', 'Liam', 'Lies', 'Lotte', 'Hugo', 'Hidde', 'Olaf', 'Oscar', 'Ivo', 'Isa', 'Imke', 'Youri'];
/** Short ones, for bubbles that rise. */
export const BUBBLE_NAMES = ['Jip', 'Juul', 'Kees', 'Kim', 'Koen', 'Mees', 'Milo', 'Nina', 'Noor', 'Lex', 'Loes', 'Hugo', 'Ollie', 'Isa', 'Jet', 'Joris', 'Yoeri'];
/** Right Shift. */
export const RIGHT_NAMES = ['Tess', 'Tim', 'Tom', 'Sem', 'Siem', 'Stijn', 'Finn', 'Fien', 'Floor', 'Boris', 'Bas', 'Daan', 'Dex', 'Dirk', 'Roos', 'Ruben', 'Gijs', 'Guus', 'Wout', 'Willem', 'Vera', 'Vik', 'Anna', 'Cas', 'Coco', 'Esra', 'Emma', 'Tygo', 'Rex', 'Xander'];
/** The friends on the dark stairs. */
export const FRIENDS: { who: Actor; name: string }[] = [
  { who: 'drop', name: 'Drop' }, { who: 'karamel', name: 'Dora' }, { who: 'reiger', name: 'Reiger' }, { who: 'kleurvlek', name: 'Vlek' },
];

/** Who can be on stage for Florus. */
export const CAST: Record<string, Actor> = {
  Kolos: 'blijkolos', Mol: 'mol', Kikker: 'kikker', 'Jouw held': 'hero', Dora: 'karamel', Drop: 'drop', Gorgel: 'gorgel', Reiger: 'reiger', 'De draak': 'draak',
};
export const ACTIONS: Record<string, string> = { ...DOES, zingt: '🎤' };
export const PLACES = WHERE;
export type Part = 'who' | 'does' | 'where';
/** The three acts, and what is typed after each part: first two parts, then three, then a row with a comma. */
export const SCRIPT: { part: Part; after: string }[][] = [
  [{ part: 'who', after: ' ' }, { part: 'does', after: '.' }],
  [{ part: 'who', after: ' ' }, { part: 'does', after: ' ' }, { part: 'where', after: '.' }],
  [{ part: 'who', after: ' ' }, { part: 'does', after: ', ' }, { part: 'does', after: ' en ' }, { part: 'does', after: '.' }],
];

/** Who comes to help against the Slurper, and the sentence that calls them. */
export const CALLS: Record<string, Actor> = {
  'Kolos, houd hem vast.': 'blijkolos', 'Draak, help ons.': 'draak', 'Gorgel, spuit maar.': 'gorgel', 'Mol, graaf een gat.': 'mol', 'Drop, druk op de knop.': 'drop',
  'Kikker, zing mee.': 'kikker', 'Reiger, trek mee.': 'reiger', 'Vlek, geef kleur.': 'kleurvlek', 'Wolk, regen maar.': 'bui', 'Dora, pak de stekker.': 'karamel',
};

/** The recipe card: what is typed before the player goes on alone. */
export const RECIPE = ['Mijn smaak heet ', 'Ik meng ', 'En ook ', 'Dit smaakt naar '];
/** A whole line; it ends with one mark. */
export const recipeLine = (i: number, own: string): string => `${RECIPE[i]}${own}${/[!?]$/.test(own) ? '' : '.'}`;
/** Ideas for whoever wants one; typing one is as good as thinking of one. Different first letters in every row of three. */
export const IDEAS: Record<string, string>[] = [
  { lachsmaak: '😄', wolkenhap: '☁️', feestprik: '🎉', maanijs: '🌙', zonnesap: '☀️', dropdroom: '💤' },
  { sneeuw: '❄️', honing: '🍯', toverstof: '✨', regen: '🌧️', kaneel: '🍪', bliksem: '⚡' },
  { sterren: '⭐', zeep: '🧼', popcorn: '🍿', knikkers: '🎲', water: '💧', wind: '🍃' },
  { feest: '🎉', zee: '🌊', limonade: '🍋', oma: '👵', lente: '🌷', kamperen: '⛺' },
];
/** In the Speelhal a friend has a wish. It is an idea, never a task. */
export const WISHES: { who: Actor; text: string }[] = [
  { who: 'blijkolos', text: 'Ik lust iets wat plakt en knalt!' }, { who: 'reiger', text: 'Iets met vis? Of juist niet.' }, { who: 'bui', text: 'Maak iets waar ik van moet lachen.' },
  { who: 'mol', text: 'Iets uit de grond, maar dan zoet.' }, { who: 'draak', text: 'Iets kouds, alsjeblieft!' }, { who: 'kikker', text: 'Het moet zingen in mijn buik!' }, { who: 'drop', text: 'Iets waar je wakker van blijft.' },
];
