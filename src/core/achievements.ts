import { LEFT, RIGHT } from './typing';
import { INGREDIENTS } from '../content/brew';
import type { Character } from '../content/character';
import { ARCADE, WORLDS } from '../content/worlds';
import type { Profile } from './profile';

/** `hat`, `shape` or `extra`: the part this opens in the character editor. */
export interface Achievement extends Partial<Pick<Character, 'hat' | 'shape' | 'extra'>> {
  id: string;
  title: string;
  text: string;
  icon: string;
  goal: number;
  value(p: Profile): number;
}

const letters = (p: Profile) => Object.values(p.keys).reduce((n, k) => n + k.hits, p.taps);
const feat = (id: string) => (p: Profile) => (p.feats.includes(id) ? 1 : 0);
const done = (id: string) => (p: Profile) => (p.stages[id]?.stars ? 1 : 0);

const stars = (world: number) => (p: Profile) => WORLDS[world]!.stages.reduce((n, s) => n + (p.stages[s.id]?.stars ?? 0), 0);

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'start', icon: '🔦', title: 'Licht in het donker', text: 'Speel de eerste kamer uit.', goal: 1, value: done('w1-hal') },
  { id: 'letters-250', icon: '🍬', title: 'Snoepzak', text: 'Typ 250 goede letters.', goal: 250, value: letters },
  { id: 'letters-2000', icon: '🛒', title: 'Snoepwinkel', text: 'Typ 2000 goede letters.', goal: 2000, value: letters, hat: 'bloem' },
  { id: 'letters-10000', icon: '🏭', title: 'Snoepfabriek', text: 'Typ 10.000 goede letters.', goal: 10000, value: letters },
  { id: 'combo-20', icon: '🔥', title: 'Lekker bezig', text: 'Typ 20 letters achter elkaar goed.', goal: 20, value: (p) => p.bestCombo },
  { id: 'combo-75', icon: '🌋', title: 'Niet te stoppen', text: 'Typ 75 letters achter elkaar goed.', goal: 75, value: (p) => p.bestCombo },
  { id: 'perfect', icon: '💎', title: 'Foutloos', text: 'Speel een kamer uit zonder één fout.', goal: 1, value: feat('perfect') },
  { id: 'kart', icon: '🏁', title: 'Pole position', text: 'Word eerste in een snoepkartrace.', goal: 1, value: feat('kart-first'), hat: 'helm' },
  { id: 'code', icon: '🗝️', title: 'Meesterspeurder', text: 'Kraak een codedeur in drie pogingen of minder.', goal: 1, value: feat('door-first-try'), hat: 'detective' },
  { id: 'nopeek', icon: '🙈', title: 'Zonder spieken', text: 'Haal een kamer met het toetsenbord uit beeld en 90% goed.', goal: 1, value: feat('no-peek'), hat: 'tovenaar' },
  { id: 'nohit', icon: '🛡️', title: 'Onkwetsbaar', text: 'Versla een baas zonder een hartje te verliezen.', goal: 1, value: feat('boss-no-hit') },
  { id: 'world1', icon: '📜', title: 'Eerste receptstuk', text: 'Versla de Kauwgomkolos.', goal: 1, value: done('w1-baas'), hat: 'kroon' },
  { id: 'mastery', icon: '🏠', title: 'Vingers thuis', text: 'Word meester van alle zeven letters van wereld 1.', goal: 7, value: (p) => [...'asdfjkl'].filter((c) => p.mastered.includes(c)).length, extra: 'medaille' },
  { id: 'stars-w1', icon: '🌟', title: 'Sterrenregen', text: 'Haal alle sterren van wereld 1.', goal: WORLDS[0]!.stages.length * 3, value: stars(0) },
  { id: 'world2', icon: '🌈', title: 'Tweede receptstuk', text: 'Versla de Grote Gorgel.', goal: 1, value: done('w2-baas'), hat: 'lelie' },
  { id: 'mastery-2', icon: '🐸', title: 'Moerasvingers', text: 'Word meester van de E, N, I, R, G en H.', goal: 6, value: (p) => [...'enirgh'].filter((c) => p.mastered.includes(c)).length },
  { id: 'stars-w2', icon: '✨', title: 'Vuurvliegjes', text: 'Haal alle sterren van wereld 2.', goal: WORLDS[1]!.stages.length * 3, value: stars(1) },
  { id: 'world3', icon: '🐉', title: 'Derde receptstuk', text: 'Koel de Fonduedraak af.', goal: 1, value: done('w3-baas'), hat: 'mijnlamp' },
  { id: 'mastery-3', icon: '🌶️', title: 'Vulkaanvingers', text: 'Word meester van de T, U, O, W en M.', goal: 5, value: (p) => [...'tuowm'].filter((c) => p.mastered.includes(c)).length },
  { id: 'stars-w3', icon: '💫', title: 'Vonkenregen', text: 'Haal alle sterren van wereld 3.', goal: WORLDS[2]!.stages.length * 3, value: stars(2) },
  { id: 'world4', icon: '⛈️', title: 'Vierde receptstuk', text: 'Laat de Brombui lachen.', goal: 1, value: done('w4-baas'), hat: 'regenboog' },
  { id: 'mastery-4', icon: '☁️', title: 'Wolkenvingers', text: 'Word meester van de B, V, P, C en Z.', goal: 5, value: (p) => [...'bvpcz'].filter((c) => p.mastered.includes(c)).length },
  { id: 'stars-w4', icon: '🌌', title: 'Sterrenhemel', text: 'Haal alle sterren van wereld 4.', goal: WORLDS[3]!.stages.length * 3, value: stars(3) },
  { id: 'world5', icon: '🎨', title: 'Vijfde receptstuk', text: 'Geef de Grijze Vlek zijn smaken terug.', goal: 1, value: done('w5-baas'), shape: 'vlek' },
  { id: 'mastery-5', icon: '🌀', title: 'Doolhofvingers', text: 'Word meester van de Q, X en Y.', goal: 3, value: (p) => [...'qxy'].filter((c) => p.mastered.includes(c)).length },
  { id: 'stars-w5', icon: '🌠', title: 'Dropsterren', text: 'Haal alle sterren van wereld 5.', goal: WORLDS[4]!.stages.length * 3, value: stars(4) },
  { id: 'explorer', icon: '🧭', title: 'Padvinder', text: 'Vind alle vier de lolly’s in het dropdoolhof.', goal: 1, value: feat('explorer'), hat: 'kompas' },
  { id: 'mouse', icon: '🐭', title: 'Muisstil', text: 'Sluip langs Poes zonder dat ze “Mrauw” zegt.', goal: 1, value: feat('mouse'), extra: 'poes' },
  { id: 'world6', icon: '🥄', title: 'Smaakmaker', text: 'Bedenk smaak 1000.', goal: 1, value: done('w6-recept'), extra: 'lepel' },
  { id: 'mastery-6', icon: '🔠', title: 'Grote letters', text: 'Word meester van de linker- en de rechter-Shift.', goal: 2, value: (p) => [LEFT, RIGHT].filter((c) => p.mastered.includes(c)).length },
  { id: 'stars-w6', icon: '🗼', title: 'Torensterren', text: 'Haal alle sterren van wereld 6.', goal: WORLDS[5]!.stages.length * 3, value: stars(5) },
  { id: 'recipe-friend', icon: '💌', title: 'Voor een vriend', text: 'Bedenk in de Speelhal een smaak voor een vriend.', goal: 1, value: done('arcade-recept'), hat: 'proefmuts' },
  { id: 'sharp-eye', icon: '👀', title: 'Scherpe ogen', text: 'Raad drie dieren in de wol al na één woord.', goal: 1, value: feat('sharp-eye'), hat: 'wolk' },
  { id: 'planner', icon: '🎲', title: 'Slimme stappen', text: 'Maak op het regenboogpad zes dieren wakker.', goal: 1, value: feat('planner'), extra: 'paraplu' },
  { id: 'waiter', icon: '🍫', title: 'Topkelner', text: 'Geef in de bonbonbar elk dier meteen wat het wil.', goal: 1, value: feat('waiter'), hat: 'ijsje' },
  { id: 'sleuth', icon: '🔎', title: 'Speurneus', text: 'Vind de dief zonder iemand voor niets weg te sturen.', goal: 1, value: feat('sleuth') },
  { id: 'memory', icon: '🐘', title: 'Goed onthouden', text: 'Typ in het kikkerkoor alle verstopte woorden in één keer goed.', goal: 1, value: feat('memory') },
  { id: 'taster', icon: '🥤', title: 'Proefkonijn', text: 'Gebruik alle ingrediënten in je limonades.', goal: Object.keys(INGREDIENTS).length, value: (p) => p.tasted.filter((x) => Object.hasOwn(INGREDIENTS, x)).length, hat: 'rietje' },
  { id: 'comeback', icon: '💪', title: 'Doorzetter', text: 'Win een kamer die eerst niet lukte.', goal: 1, value: feat('comeback') },
  { id: 'tamer', icon: '🦁', title: 'Lettertemmer', text: 'Word meester van een letter die vaak misging.', goal: 1, value: feat('letter-tamer') },
  { id: 'arcade', icon: '🕹️', title: 'Proeverij', text: 'Win vier verschillende spellen in de Speelhal.', goal: 4, value: (p) => ARCADE.filter(({ game }) => p.stages[`arcade-${game}`]?.stars).length, shape: 'robot' },
  { id: 'breaks', icon: '🤸', title: 'Stuiterbal', text: 'Doe 5 beweegpauzes.', goal: 5, value: (p) => p.breaks },
  { id: 'gym', icon: '🖐️', title: 'Vingeracrobaat', text: 'Doe 10 verschillende oefeningen in de vingergym.', goal: 10, value: (p) => p.gym.length },
  { id: 'days-5', icon: '📅', title: 'Vaste kracht', text: 'Speel op 5 verschillende dagen.', goal: 5, value: (p) => p.days.length },
];

/** Records and returns achievements that were just reached. */
export function unlockAchievements(p: Profile): Achievement[] {
  const fresh = ACHIEVEMENTS.filter((a) => !p.achievements.includes(a.id) && a.value(p) >= a.goal);
  p.achievements.push(...fresh.map((a) => a.id));
  return fresh;
}
