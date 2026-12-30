export type GameKind = 'splash' | 'hap' | 'kart' | 'door' | 'boss';
export type Speaker = 'spekkie' | 'karamel' | 'drop' | 'kolos' | 'briefje';
export interface Line { who: Speaker; text: string }

export interface Stage {
  id: string;
  game: GameKind;
  title: string;
  goal: string;
  /** Letters introduced here; they are practised before the game starts. */
  newKeys: string;
  /** Only letters introduced up to and including this stage (checked by a test). */
  words: string[];
  intro: Line[];
  outro: Line[];
  clue?: string;
  password?: string;
  /** Position on the map, in percent. */
  at: [number, number];
}

const WORDS = [
  'als', 'las', 'jas', 'das', 'kas', 'dak', 'lak', 'sla', 'dal', 'kaas', 'kaal', 'klas',
  'slak', 'sjaal', 'salsa', 'kassa', 'daad', 'kaak', 'laf', 'af', 'klad', 'afdak',
];

export const WORLD1: Stage[] = [
  {
    id: 'w1-hal', game: 'splash', title: 'De donkere hal', at: [10, 66],
    goal: 'Typ de letters en verf de vloer. De Grijze Vlek verft terug!',
    newKeys: 'fj', words: ['f', 'j'],
    intro: [
      { who: 'karamel', text: 'Eindelijk, je bent er! Ik ben Dora Karamel, de baas van deze snoepfabriek. Vannacht viel alles stil.' },
      { who: 'karamel', text: 'Het Recept van Duizend Smaken is weg. In zes stukken gescheurd! Zonder dat recept wordt al ons snoep grijs.' },
      { who: 'spekkie', text: 'Hoi! Ik ben Spekkie. De machines luisteren alleen naar getypte letters. Maar het licht is uit, dus je kunt je handen niet zien...' },
      { who: 'spekkie', text: 'Geeft niks! Voel met je wijsvingers. Op de F en de J zit een klein streepje. Daar beginnen we altijd.' },
    ],
    outro: [
      { who: 'spekkie', text: 'De hal heeft weer kleur! En kijk: onder die grijze vlek zit iets.' },
    ],
    clue: 'spoor',
  },
  {
    id: 'w1-zuig', game: 'hap', title: 'De snoepregen', at: [25, 34],
    goal: 'Typ wat er valt en hap het op. Zuigkracht vol? Druk op spatie!',
    newKeys: 'dk', words: ['f', 'j', 'd', 'k', 'dk', 'fj', 'kd', 'jf'],
    intro: [
      { who: 'spekkie', text: 'Pas op! De snoepmachine is op hol geslagen. Het regent snoep!' },
      { who: 'spekkie', text: 'Jij kunt toch goed happen? Je middelvingers mogen nu ook meedoen: de D en de K.' },
    ],
    outro: [
      { who: 'spekkie', text: 'Buuurp. Pardon. Hé, er zat een briefje in dat laatste snoepje!' },
    ],
    clue: 'spiegel',
  },
  {
    id: 'w1-siroop', game: 'splash', title: 'De siroopvloer', at: [40, 64],
    goal: 'Verf meer vloer dan de Grijze Vlek. Een reeks van 10 geeft een megaplons!',
    newKeys: 'sl', words: ['s', 'l', 'd', 'k', 'f', 'j', 'sl', 'ls', 'dl', 'ks'],
    intro: [
      { who: 'drop', text: 'Wie is daar? O, jij bent het. Ik ben Drop, de nachtwaker. Ik heb niks gezien hoor. Ik sliep. Eh, ik bedoel: ik waakte.' },
      { who: 'spekkie', text: 'Hmm, verdacht... Kijk, de Vlek is terug! Nu ook met je ringvingers: de S en de L.' },
    ],
    outro: [
      { who: 'drop', text: 'Knap gedaan. Nu je het zegt: ik hoorde vannacht wel gespetter. Alsof iemand door het water ging.' },
    ],
    clue: 'peddel',
  },
  {
    id: 'w1-race', game: 'kart', title: 'De lopendebandrace', at: [55, 32],
    goal: 'Elke goede letter geeft gas. Typ gouden woorden foutloos voor een verrassing!',
    newKeys: 'a', words: WORDS.filter((w) => w.length <= 5),
    intro: [
      { who: 'spekkie', text: 'Daar gaat iemand vandoor, met een snoepkart over de lopende band! Erachteraan!' },
      { who: 'spekkie', text: 'Met je linkerpink op de A kun je echte woorden typen. Rustig typen zonder fouten is sneller dan je denkt.' },
    ],
    outro: [
      { who: 'spekkie', text: 'Hij is ontsnapt door een deur met een codeslot. Maar hij liet wel iets vallen!' },
    ],
    clue: 'letters',
  },
  {
    id: 'w1-deur', game: 'door', title: 'De codedeur', at: [69, 62],
    goal: 'Los het raadsel op met je aanwijzingen en typ het wachtwoord.',
    newKeys: '', words: [], password: 'kajak',
    intro: [
      { who: 'spekkie', text: 'Een deur met een wachtwoord. Wij hebben vier aanwijzingen gevonden. Denk goed na, speurneus!' },
    ],
    outro: [
      { who: 'spekkie', text: 'KLIK! Achter de deur stroomt een rivier van chocolademelk. En daar ligt een kajak! Maar... wat gromt daar?' },
    ],
  },
  {
    id: 'w1-baas', game: 'boss', title: 'De Kauwgomkolos', at: [87, 38],
    goal: 'Typ het woord voordat de Kolos aanvalt. Is hij duizelig? Typ alles wat je ziet!',
    newKeys: '', words: WORDS,
    intro: [
      { who: 'kolos', text: 'GROMMEL! Niemand vaart weg met mijn kajak! Ik bewaak hier een stuk papier. Dat moest van... dat zeg ik niet!' },
      { who: 'spekkie', text: 'Hij heeft een stuk van het recept! Vingers op de F en de J. Diep ademhalen. Jij kunt dit!' },
    ],
    outro: [
      { who: 'kolos', text: 'Au... sorry. Ik was altijd een lieve kauwgombal. Totdat iemand mij grijs maakte. Iemand die zei dat hij niets meer kon proeven...' },
      { who: 'spekkie', text: 'Niets meer kon proeven? Wat zielig. En wat raar! We hebben het eerste stuk van het recept. Nog vijf te gaan!' },
      { who: 'karamel', text: 'Fantastisch! De kajak ligt klaar. De rivier stroomt naar het Limonademoeras. Rust maar uit, het avontuur gaat snel verder.' },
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
