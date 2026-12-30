import type { Backdrop, Beat } from './story';

export type GameKind = 'splash' | 'hap' | 'kart' | 'door' | 'boss';
export interface Stage {
  id: string;
  game: GameKind;
  title: string;
  goal: string;
  /** Letters introduced here; they are practised before the game starts. */
  newKeys: string;
  /** Only letters introduced up to and including this stage (checked by a test). */
  words: string[];
  scene: Backdrop;
  intro: Beat[];
  outro: Beat[];
  /** What to type while a boss is dizzy. */
  burst?: string[];
  clue?: string;
  password?: string;
  /** Clues that belong to the riddle. */
  clues?: string[];
  /** Extra hint after each wrong guess, from vague to clear. */
  nuggets?: string[];
  /** Position on the map, in percent. */
  at: [number, number];
}

const WORDS = [
  'als', 'las', 'jas', 'das', 'kas', 'dak', 'lak', 'sla', 'dal', 'kaas', 'kaal', 'klas',
  'slak', 'sjaal', 'salsa', 'kassa', 'alaaf', 'kaak', 'laf', 'af', 'kalk', 'afdak', 'ja', 'jaja', 'kalf', 'sjaals',
];

/** Nonsense codes for the machines: they give F and J, which are rare in Dutch words, more turns. */
const CODES = ['jf', 'fj', 'jkl', 'fds', 'jkf', 'dfj', 'lkj', 'sdf'];

export const WORLD1: Stage[] = [
  {
    id: 'w1-hal', game: 'splash', title: 'De donkere hal', at: [10, 66],
    goal: 'Typ de letters en verf de vloer. De Grijze Vlek verft terug!',
    newKeys: 'fj', words: ['f', 'j'],
    scene: 'hal',
    intro: [
      { cues: [{ light: true }, { in: 'karamel', at: 74 }, { in: 'hero', at: 24, from: 'left' }], who: 'karamel', text: 'Daar ben je! Kijk, ons grootste geheim...' },
      { cues: [{ prop: '📜', at: 50 }, { act: 'karamel', do: 'jump' }], who: 'karamel', text: 'Het Recept van Duizend Smaken!' },
      { cues: [{ light: false }, { quake: true }, { in: 'vlek', at: 50, from: 'right' }] },
      { cues: [{ clear: true }, { act: 'vlek', do: 'jump' }] },
      { cues: [{ out: 'vlek', to: 'left' }, { act: 'hero', do: 'spin' }] },
      { cues: [{ act: 'karamel', do: 'shake' }], who: 'karamel', text: 'Weg! In zes stukken gescheurd!' },
      { cues: [{ grey: 'karamel', on: true }], who: 'karamel', text: 'Zonder recept wordt alles grijs. Ik ook!' },
      { cues: [{ in: 'spekkie', at: 46, from: 'up' }], who: 'spekkie', text: 'Hoi! Ik ben Spekkie. Ik help je!' },
      { cues: [{ act: 'spekkie', do: 'jump' }], who: 'spekkie', text: 'De machines luisteren naar letters. Typ maar!' },
      { who: 'spekkie', text: 'Het is donker. Voel maar: op F en J zit een streepje.' },
    ],
    outro: [
      { cues: [{ light: false }, { in: 'hero', at: 26, from: 'left' }, { in: 'spekkie', at: 42, from: 'left' }, { in: 'vlek', at: 74 }] },
      { cues: [{ light: true }, { act: 'vlek', do: 'shake' }, { act: 'hero', do: 'jump' }] },
      { cues: [{ out: 'vlek', to: 'right' }, { prop: '👣', at: 70 }] },
      { cues: [{ go: 'spekkie', at: 56 }], who: 'spekkie', text: 'Kleur! En kijk... natte voetstapjes!' },
    ],
    clue: 'spoor',
  },
  {
    id: 'w1-zuig', game: 'hap', title: 'De snoepregen', at: [25, 34],
    goal: 'Typ wat er valt en hap het op. Zuigkracht vol? Druk op spatie!',
    newKeys: 'dk', words: ['f', 'j', 'd', 'k', 'dk', 'fj', 'kd', 'jf'],
    scene: 'machine',
    intro: [
      { cues: [{ light: true }, { in: 'hero', at: 24, from: 'left' }, { in: 'spekkie', at: 42, from: 'left' }] },
      { cues: [{ quake: true }, { prop: '🍬', at: 58 }, { prop: '🍭', at: 72 }, { prop: '🍬', at: 86 }, { act: 'spekkie', do: 'shake' }], who: 'spekkie', text: 'Help! De snoepmachine is op hol!' },
      { cues: [{ act: 'hero', do: 'grow' }], who: 'spekkie', text: 'Hap alles op! Je middelvingers helpen: D en K.' },
    ],
    outro: [
      { cues: [{ light: true }, { in: 'hero', at: 36 }, { in: 'spekkie', at: 60, from: 'right' }, { act: 'hero', do: 'grow' }], who: 'hero', text: 'Boeeeeer!' },
      { cues: [{ prop: '💌', at: 48 }, { act: 'spekkie', do: 'jump' }], who: 'spekkie', text: 'Een briefje! In een snoepje?' },
    ],
    clue: 'spiegel',
  },
  {
    id: 'w1-siroop', game: 'splash', title: 'De siroopvloer', at: [40, 64],
    goal: 'Verf meer vloer dan de Grijze Vlek. Een reeks van 10 geeft een megaplons!',
    newKeys: 'sl', words: ['s', 'l', 'd', 'k', 'f', 'j', 'sl', 'ls', 'dl', 'ks'],
    scene: 'siroop',
    intro: [
      { cues: [{ light: false }, { in: 'hero', at: 20, from: 'left' }, { in: 'spekkie', at: 36, from: 'left' }, { in: 'drop', at: 74, from: 'right' }], who: 'drop', text: 'Halt! Wie is daar? O, jij bent het.' },
      { cues: [{ go: 'spekkie', at: 50 }], who: 'spekkie', text: 'Drop, heb jij vannacht iets gezien?' },
      { cues: [{ act: 'drop', do: 'shake' }], who: 'drop', text: 'Ik? Nee! Ik sliep. Eh... ik waakte!' },
      { cues: [{ go: 'spekkie', at: 60 }], who: 'spekkie', text: 'Hmmmm...' },
      { cues: [{ quake: true }, { in: 'vlek', at: 90, from: 'right' }, { act: 'drop', do: 'jump' }], who: 'spekkie', text: 'De Vlek! Ringvingers klaar: S en L.' },
    ],
    outro: [
      { cues: [{ light: true }, { in: 'hero', at: 24 }, { in: 'spekkie', at: 42 }, { in: 'drop', at: 78 }, { act: 'hero', do: 'jump' }] },
      { who: 'drop', text: 'Knap! Nu weet ik het weer: ik hoorde gespetter.' },
      { cues: [{ prop: '🛶', at: 60 }, { go: 'spekkie', at: 50 }], who: 'spekkie', text: 'Een peddel! Van wie zou die zijn?' },
    ],
    clue: 'peddel',
  },
  {
    id: 'w1-race', game: 'kart', title: 'De lopendebandrace', at: [55, 32],
    goal: 'Elke goede letter geeft gas. Typ gouden woorden foutloos voor een verrassing!',
    newKeys: 'a', words: [...WORDS.filter((w) => w.length <= 5), ...CODES],
    scene: 'band',
    intro: [
      { cues: [{ light: true }, { in: 'hero', at: 22, from: 'left' }, { in: 'spekkie', at: 38, from: 'left' }] },
      { cues: [{ in: 'schim', at: 74, from: 'right' }, { act: 'spekkie', do: 'jump' }], who: 'spekkie', text: 'Hé! Wie is dat?' },
      { cues: [{ out: 'schim', to: 'right' }, { quake: true }] },
      { cues: [{ go: 'hero', at: 50 }], who: 'spekkie', text: 'Erachteraan! Linkerpink op de A. Vol gas!' },
    ],
    outro: [
      { cues: [{ light: true }, { in: 'hero', at: 24, from: 'left' }, { in: 'spekkie', at: 40, from: 'left' }, { in: 'schim', at: 80 }] },
      { cues: [{ out: 'schim', to: 'right' }, { prop: '🔤', at: 70 }, { act: 'hero', do: 'shake' }] },
      { cues: [{ go: 'spekkie', at: 58 }], who: 'spekkie', text: 'Ontsnapt! Maar hij liet iets vallen.' },
    ],
    clue: 'letters',
  },
  {
    id: 'w1-deur', game: 'door', title: 'De codedeur', at: [69, 62],
    goal: 'Raad het wachtwoord! Na elke poging helpen de kleuren je verder.',
    newKeys: '', words: [], password: 'kajak', clues: ['spoor', 'spiegel', 'peddel', 'letters'],
    nuggets: [
      'Je zoekt iets dat vaart. Lang en smal!',
      'De eerste en de laatste letter zijn hetzelfde!',
      'Je zit er vaak alleen in, met een dubbele peddel. Ka...',
    ],
    scene: 'deur',
    intro: [
      { cues: [{ light: true }, { in: 'hero', at: 22, from: 'left' }, { in: 'spekkie', at: 38, from: 'left' }], who: 'spekkie', text: 'Op slot! Wat is het wachtwoord?' },
      { cues: [{ act: 'spekkie', do: 'spin' }], who: 'spekkie', text: 'Raad maar! Elke poging geeft een nieuwe hint.' },
    ],
    outro: [
      { cues: [{ light: true }, { in: 'hero', at: 24, from: 'left' }, { in: 'spekkie', at: 40, from: 'left' }, { act: 'hero', do: 'jump' }], who: 'spekkie', text: 'Een rivier van chocolademelk! En een kajak!' },
      { cues: [{ quake: true }, { light: false }, { act: 'spekkie', do: 'shake' }], who: 'spekkie', text: 'Eh... wat gromt daar?' },
    ],
  },
  {
    id: 'w1-baas', game: 'boss', title: 'De Kauwgomkolos', at: [87, 38],
    goal: 'Typ het woord voordat de Kolos aanvalt. Is hij duizelig? Typ alles wat je ziet!',
    newKeys: '', words: [...WORDS, ...CODES], burst: ['fj', 'jf', 'dk', 'kd', 'fk', 'jd'],
    scene: 'rivier',
    intro: [
      { cues: [{ light: false }, { in: 'hero', at: 18, from: 'left' }, { in: 'spekkie', at: 34, from: 'left' }] },
      { cues: [{ quake: true }, { grey: 'kolos', on: true }, { in: 'kolos', at: 76, from: 'right' }], who: 'kolos', text: 'GROMMEL! Blijf van mijn kajak af!' },
      { cues: [{ act: 'spekkie', do: 'jump' }, { prop: '📜', at: 58 }], who: 'spekkie', text: 'Kijk! Hij heeft een stuk van het recept!' },
      { who: 'spekkie', text: 'Vingers op F en J. Adem in... en uit. Jij kunt dit!' },
    ],
    outro: [
      { cues: [{ light: false }, { in: 'hero', at: 18 }, { in: 'spekkie', at: 34 }, { grey: 'kolos', on: true }, { in: 'kolos', at: 76 }, { act: 'kolos', do: 'faint' }] },
      { cues: [{ light: true }, { grey: 'kolos', on: false }, { act: 'kolos', do: 'jump' }], who: 'kolos', text: 'Hé! Ik ben weer roze!' },
      { who: 'kolos', text: 'Iemand maakte mij grijs. Hij kan niets meer proeven.' },
      { cues: [{ prop: '📜', at: 50 }, { act: 'hero', do: 'spin' }], who: 'spekkie', text: 'Eén stuk van het recept! Nog vijf!' },
      { cues: [{ clear: true }, { in: 'karamel', at: 50, from: 'up' }], who: 'karamel', text: 'Knap gedaan, held. De kajak ligt klaar!' },
      { cues: [{ act: 'hero', do: 'jump' }, { act: 'spekkie', do: 'jump' }, { act: 'kolos', do: 'jump' }, { act: 'karamel', do: 'jump' }] },
    ],
    clue: 'lepel',
  },
];

export const CLUES: Record<string, { icon: string; title: string; text: string }> = {
  spoor: { icon: '👣', title: 'Natte voetstappen', text: 'Kleine voetstappen, nat en plakkerig. De dief kwam over het water.' },
  spiegel: { icon: '🪞', title: 'Briefje in een snoepje', text: '“Lees mij van voor naar achter. Lees mij van achter naar voor. Ik blijf altijd hetzelfde.”' },
  peddel: { icon: '🛶', title: 'Een gebroken peddel', text: 'Een peddel met aan beide kanten een blad. In welke smalle boot gebruik je die?' },
  letters: { icon: '🔤', title: 'Een stukje karton', text: '“Wachtwoord: 5 letters. De eerste is een K.”' },
  lepel: { icon: '🥄', title: 'Een oude proeflepel', text: 'Een zilveren lepel met de letter F erop. Wie in de fabriek had zo’n lepel nodig? En wat proeft hij nu?' },
};

/** Later worlds: shown on the map as locked. The letters are the teaching plan. */
export const WORLDS = [
  { name: 'De Donkere Fabriek', keys: 'asdfjkl' },
  { name: 'Het Limonademoeras', keys: 'gheirn' },
  { name: 'De Chocoladevulkaan', keys: 'tuowm' },
  { name: 'De Suikerspinwolken', keys: 'bvpcz' },
  { name: 'Het Droplabyrint', keys: 'qxy,.' },
  { name: 'De Toren van Smaken', keys: 'ABC' },
];

export function knownKeys(stageId: string): string {
  let keys = '';
  for (const s of WORLD1) {
    keys += s.newKeys;
    if (s.id === stageId) break;
  }
  return keys;
}

const ARCADE_LENGTH: Record<string, number> = { splash: 2, hap: 4, kart: 99, boss: 99 };

/** The first room with a mini game opens that game in the Speelhal. */
export const arcadeSource = (game: GameKind) => WORLD1.find((s) => s.game === game)!;
export const ARCADE_GAMES: GameKind[] = ['splash', 'hap', 'kart', 'boss'];

/** A free-play room: everything that can be typed with the letters known so far. */
export function arcadeStage(game: GameKind, title: string, reached: Stage[]): Stage {
  const letters = [...new Set(reached.map((s) => s.newKeys).join(''))];
  const pairs = letters.flatMap((a) => letters.filter((b) => b !== a).map((b) => a + b));
  const short = game === 'splash' || game === 'hap';
  const fitting = [...new Set([...(short ? letters : []), ...(short ? pairs : []), ...reached.flatMap((s) => s.words)])]
    .filter((w) => w.length <= ARCADE_LENGTH[game]!);
  const source = arcadeSource(game);
  return { ...source, id: `arcade-${game}`, title, newKeys: '', words: fitting, intro: [], outro: [], clue: undefined };
}
