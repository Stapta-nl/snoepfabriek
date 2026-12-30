export interface Character { shape: string; color: string; eyes: string; mouth: string; hat: string }

export const CHARACTER_OPTIONS: Record<keyof Character, string[]> = {
  shape: ['winegum', 'spekje', 'beer', 'ster', 'lolly', 'boon', 'kat', 'hond', 'konijn', 'vos', 'panda', 'kikker', 'pinguin', 'uil'],
  color: ['framboos', 'sinaas', 'citroen', 'appel', 'munt', 'bosbes', 'druif', 'cacao'],
  eyes: ['rond', 'blij', 'stoer', 'slaperig', 'knipoog'],
  mouth: ['lach', 'grijns', 'oeps', 'tong', 'tand'],
  hat: ['geen', 'pet', 'koksmuts', 'strik', 'detective', 'helm', 'tovenaar', 'bloem', 'kroon', 'lelie', 'rietje', 'mijnlamp', 'ijsje'],
};

export const DEFAULT_CHARACTER: Character = { shape: 'winegum', color: 'framboos', eyes: 'rond', mouth: 'lach', hat: 'geen' };

export const COLORS: Record<string, string> = {
  framboos: '#ff4f79', sinaas: '#ff8a3d', citroen: '#ffd23f', appel: '#7ed957',
  munt: '#35d6b5', bosbes: '#4aa8ff', druif: '#a77bff', cacao: '#b9774a',
};
