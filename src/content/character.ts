export interface Character { shape: string; color: string; eyes: string; mouth: string; hat: string; extra: string }

export const CHARACTER_OPTIONS: Record<keyof Character, string[]> = {
  shape: ['winegum', 'spekje', 'beer', 'ster', 'lolly', 'boon', 'kat', 'hond', 'konijn', 'vos', 'panda', 'kikker', 'pinguin', 'uil', 'cupcake', 'octopus', 'eenhoorn', 'draakje', 'robot', 'vlek'],
  color: ['framboos', 'sinaas', 'citroen', 'appel', 'munt', 'bosbes', 'druif', 'cacao'],
  eyes: ['rond', 'blij', 'stoer', 'slaperig', 'knipoog'],
  mouth: ['lach', 'grijns', 'oeps', 'tong', 'tand'],
  hat: ['geen', 'pet', 'koksmuts', 'strik', 'detective', 'helm', 'tovenaar', 'bloem', 'kroon', 'lelie', 'rietje', 'mijnlamp', 'ijsje', 'regenboog', 'wolk', 'kompas', 'proefmuts'],
  extra: ['geen', 'bril', 'sjaal', 'ballon', 'vleugels', 'cape', 'medaille', 'paraplu', 'poes', 'lepel'],
};

/** Parts that open at a snoepniveau. Prizes open parts too, see achievements.ts; everything else is free. */
export const PART_LEVELS: Partial<Record<keyof Character, Record<string, number>>> = {
  shape: { octopus: 3, eenhoorn: 5, draakje: 7 },
  extra: { sjaal: 2, ballon: 4, vleugels: 6, cape: 8 },
};

/**
 * What the editor offered before it kept track of what a player has seen. Never add to this list: a part
 * that is not on it gets a "Nieuw" mark by itself.
 */
export const FIRST_OPTIONS: Partial<Record<keyof Character, string[]>> = {
  shape: ['winegum', 'spekje', 'beer', 'ster', 'lolly', 'boon', 'kat', 'hond', 'konijn', 'vos', 'panda', 'kikker', 'pinguin', 'uil'],
  color: ['framboos', 'sinaas', 'citroen', 'appel', 'munt', 'bosbes', 'druif', 'cacao'],
  eyes: ['rond', 'blij', 'stoer', 'slaperig', 'knipoog'],
  mouth: ['lach', 'grijns', 'oeps', 'tong', 'tand'],
  hat: ['geen', 'pet', 'koksmuts', 'strik', 'detective', 'helm', 'tovenaar', 'bloem', 'kroon', 'lelie', 'rietje', 'mijnlamp', 'ijsje'],
  extra: ['geen'],
};

export const DEFAULT_CHARACTER: Character = { shape: 'winegum', color: 'framboos', eyes: 'rond', mouth: 'lach', hat: 'geen', extra: 'geen' };

export const COLORS: Record<string, string> = {
  framboos: '#ff4f79', sinaas: '#ff8a3d', citroen: '#ffd23f', appel: '#7ed957',
  munt: '#35d6b5', bosbes: '#4aa8ff', druif: '#a77bff', cacao: '#b9774a',
};
