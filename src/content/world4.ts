import type { Clue, Stage } from './stage';

/**
 * No B, V or F/G/R/T jump of two rows on one finger (br, vr, rb, rv, bt, tb), no C next to E, no M or N next to U.
 * V comes before B, with a room in between, because they share a finger.
 */
const VP = [
  'van', 'vis', 'vos', 'veel', 'vier', 'vijf', 'vallen', 'vogel', 'vliegen', 'vleugel', 'vlinder', 'vinger', 'voet', 'vuur', 'avond', 'oven',
  'op', 'pen', 'pet', 'pan', 'pijl', 'poes', 'poot', 'paard', 'piloot', 'slapen', 'lamp', 'soep', 'kip', 'spin', 'spoor', 'lopen',
];
/** Short ones to eat. */
const VP_SHORT = [
  'vla', 'vet', 'vork', 'vorm', 'vast', 'vol', 'vlek', 'vies', 'vlug', 'over', 'even', 'lief', 'stap', 'top', 'stop',
  'pak', 'plek', 'plons', 'park', 'trap', 'spel', 'spek', 'prijs', 'knop',
  'film', 'veer', 'veld', 'vijf', 'hoi', 'kom',
];
/** To pull wool with: B and C, and no V yet. */
const BC = [
  'bed', 'bal', 'bank', 'bos', 'boom', 'boot', 'bij', 'baas', 'blij', 'blad', 'bloem', 'blauw', 'boter', 'bakken', 'krab', 'web', 'kabel',
  'lach', 'licht', 'nacht', 'acht', 'dicht', 'lucht', 'bocht', 'wacht', 'school', 'kachel', 'cola', 'cake', 'clown', 'actie', 'chocola',
];
/** For the board: every length from 2 to 7, with V and B mixed. */
const STEPS = [
  'ja', 'op', 'en', 'bel', 'vel', 'pop', 'dag', 'hoi', 'vaas', 'berg', 'boog', 'wolk', 'duif', 'klap', 'acht', 'boven', 'leven', 'vlieg', 'appel', 'tocht',
  'komen', 'bever', 'avocado', 'wolken', 'cactus', 'ballon', 'spoken', 'vijver', 'winkel', 'bibber', 'glijden', 'dolfijn', 'vlinder', 'ijsbeer', 'vliegen', 'olifant',
  'vlag', 'vogel', 'bloem', 'beker', 'clown', 'bocht',
];
/** Plus Z. None with A next to Z, which is one little finger twice, and words in between that rest it. */
const Z = [
  'zee', 'zon', 'zus', 'zoet', 'zout', 'zuur', 'zeep', 'zeil', 'zelf', 'zoen', 'zomer', 'zilver', 'zingen', 'zwaan', 'zwemmen',
  'ezel', 'bezem', 'lezen', 'kiezen', 'reizen', 'zoeken', 'verzinnen',
  'mooi', 'melk', 'molen', 'stoel', 'honing', 'knoop', 'wolk', 'boom',
];
const BOSS = [
  'zweef', 'zon', 'zing', 'zoek', 'bui', 'boven', 'bloem', 'blij', 'bibber', 'veer', 'vlieg', 'vang', 'vlug', 'vast', 'pluis', 'plof', 'dapper', 'spring', 'stap',
  'lucht', 'lach', 'wacht', 'school', 'regen', 'wind', 'wolk', 'donder', 'kietel', 'hoog', 'samen', 'droog', 'nat', 'kom', 'hop', 'zeker',
  'vlucht', 'bocht', 'zucht', 'beven', 'bezem', 'clown',
];

export const WORLD4: Stage[] = [
  {
    id: 'w4-sterren', game: 'sterren', title: 'De sterrenvlucht', at: [8, 66],
    goal: 'Typ van ster naar ster. De draak tekent een plaatje. Wat wordt het?',
    newKeys: 'vp', words: VP, scene: 'nacht',
    intro: [
      { cues: [{ light: true }, { in: 'hero', at: 16, from: 'left' }, { in: 'spekkie', at: 29, from: 'left' }, { in: 'draak', at: 78, from: 'right' }], who: 'draak', text: 'Stap op mijn rug! Ik breng jullie naar de roze wolken.' },
      { cues: [{ in: 'karamel', at: 45, from: 'left' }], who: 'karamel', text: 'Ik ga mee. Ik wil F vertellen dat het me spijt.' },
      { cues: [{ light: true }, { act: 'spekkie', do: 'jump' }], who: 'spekkie', text: 'De sterren wijzen de weg! Typ, dan vliegt de draak.' },
      { who: 'spekkie', text: 'V: linkerwijsvinger omlaag. P: rechterpink omhoog. En weer terug!' },
    ],
    outro: [
      { cues: [{ light: true }, { in: 'hero', at: 16 }, { in: 'spekkie', at: 29 }, { in: 'karamel', at: 44 }, { in: 'draak', at: 84 }, { act: 'draak', do: 'jump' }], who: 'draak', text: 'We zijn er! Pas op, de wolken plakken.' },
      { cues: [{ prop: '📄', at: 60, letter: 'R' }, { act: 'spekkie', do: 'jump' }], who: 'spekkie', text: 'Een bladzijde uit het dagboek! Met een gouden R.' },
    ],
    clue: 'blad3',
  },
  {
    id: 'w4-regen', game: 'hap', title: 'De pluizenregen', at: [22, 36],
    goal: 'Typ en hap de suikerspin op. Balk vol? Druk op spatie.',
    newKeys: '', words: VP_SHORT, target: 16, scene: 'wolken',
    intro: [
      { cues: [{ light: true }, { in: 'hero', at: 22, from: 'left' }, { in: 'spekkie', at: 36, from: 'left' }, { quake: true }, { prop: '☁️', at: 60 }, { prop: '📄', at: 76 }], who: 'spekkie', text: 'Het regent suikerspin! En er vliegt papier tussendoor!' },
      { cues: [{ act: 'hero', do: 'grow' }], who: 'spekkie', text: 'Hap de lucht leeg. Maar pas op voor je baard!' },
    ],
    outro: [
      { cues: [{ light: true }, { in: 'hero', at: 22 }, { in: 'spekkie', at: 38 }, { act: 'spekkie', do: 'shake' }], who: 'spekkie', text: 'Haha! Je had een baard van suikerspin!' },
      { cues: [{ prop: '📄', at: 60, letter: 'L' }], who: 'spekkie', text: 'Bladzijde 1, met een gouden L. Maar we hadden 3 al! Raar...' },
    ],
    clue: 'blad1',
  },
  {
    id: 'w4-pluis', game: 'pluis', title: 'Wie zit er in de wol?', at: [36, 62],
    goal: 'Trek de wol weg. Zie je al wie het is? Typ de naam!',
    newKeys: 'bc', words: BC, scene: 'wolken',
    intro: [
      { cues: [{ light: true }, { in: 'hero', at: 20, from: 'left' }, { in: 'spekkie', at: 34, from: 'left' }, { prop: '☁️', at: 62 }, { prop: '☁️', at: 80 }], who: 'spekkie', text: 'Hé! Die wolken niezen!' },
      { cues: [{ quake: true }, { act: 'spekkie', do: 'jump' }], who: 'spekkie', text: 'Er zitten dieren in! Ze rolden door de suikerspin.' },
      { who: 'spekkie', text: 'B: linkerwijsvinger schuin omlaag. C: linkermiddelvinger omlaag.' },
    ],
    outro: [
      { cues: [{ light: true }, { in: 'hero', at: 20 }, { in: 'spekkie', at: 34 }, { in: 'mol', at: 72 }, { act: 'mol', do: 'shake' }], who: 'mol', text: 'Hatsjoe! Ik wilde ook mee. Toen viel ik in de wol.' },
      { cues: [{ act: 'spekkie', do: 'jump' }], who: 'spekkie', text: 'Mol in de wol! Kom maar, jij hoort erbij.' },
      { cues: [{ prop: '📄', at: 54, letter: 'U' }], who: 'mol', text: 'Dit plakte aan mijn buik. Kijk, een gouden U.' },
    ],
    clue: 'blad4',
  },
  {
    id: 'w4-bord', game: 'bord', title: 'Het regenboogpad', at: [50, 30],
    goal: 'Elke letter is één stap. Kies een woord en land op een dier!',
    newKeys: '', words: STEPS, scene: 'wolken',
    intro: [
      { cues: [{ light: true }, { in: 'hero', at: 20, from: 'left' }, { in: 'spekkie', at: 34, from: 'left' }, { in: 'mol', at: 74, from: 'left' }, { act: 'mol', do: 'shake' }], who: 'mol', text: 'Een pad van wolken! Ik durf niet omlaag te kijken.' },
      { cues: [{ act: 'spekkie', do: 'jump' }], who: 'spekkie', text: 'Elke letter is één stap. Maak de slapende dieren wakker!' },
      { cues: [{ prop: '🌈', at: 54 }], who: 'spekkie', text: 'Een regenboog? Omhoog! Een glijbaan? Wieee!' },
    ],
    outro: [
      { cues: [{ light: true }, { in: 'hero', at: 16 }, { in: 'spekkie', at: 29 }, { in: 'mol', at: 43 }, { in: 'karamel', at: 80 }, { act: 'mol', do: 'jump' }], who: 'mol', text: 'Gehaald! En ik keek lekker tóch omlaag.' },
      { cues: [{ prop: '📄', at: 62, letter: 'O' }], who: 'karamel', text: 'Een gouden O. “O, wat maakt Dora lekkere taart!”' },
      { cues: [{ act: 'karamel', do: 'shake' }], who: 'karamel', text: 'Hij was aardig over mij. En ik stuurde hem weg.' },
    ],
    clue: 'blad2',
  },
  {
    id: 'w4-toren', game: 'stapel', title: 'De gekke toren', at: [64, 60],
    goal: 'Kies en stapel tot aan het kasteel! Scheef? Stapel gewoon door!',
    newKeys: 'z', words: Z, scene: 'wolken',
    intro: [
      { cues: [{ light: true }, { in: 'hero', at: 20, from: 'left' }, { in: 'spekkie', at: 34, from: 'left' }, { in: 'mol', at: 74, from: 'left' }, { prop: '🏰', at: 54 }], who: 'spekkie', text: 'Een kasteel in de lucht! Maar waar is de trap?' },
      { cues: [{ act: 'mol', do: 'jump' }], who: 'mol', text: 'Dan stapelen we! Een bed, een taart, een zwaan...' },
      { who: 'spekkie', text: 'Z: linkerpink omlaag. Heel zacht, en weer terug.' },
    ],
    outro: [
      { cues: [{ light: true }, { in: 'hero', at: 16 }, { in: 'spekkie', at: 29 }, { in: 'mol', at: 43 }, { in: 'karamel', at: 80 }, { act: 'mol', do: 'shake' }], who: 'mol', text: 'Wiebel, wiebel... Boven! Wat een rare trap.' },
      { cues: [{ prop: '📄', at: 62, letter: 'S' }], who: 'spekkie', text: 'De laatste bladzijde! Met een gouden S.' },
      { who: 'karamel', text: '“Soms denk ik: met het recept kan ik weer proeven.”' },
    ],
    clue: 'blad5',
  },
  {
    id: 'w4-deur', game: 'door', title: 'Het luchtkasteel', at: [78, 28],
    goal: 'Hoe heet F? De gouden letters vertellen het!',
    newKeys: '', words: [], password: 'florus', clues: ['dagboek', 'blad1', 'blad2', 'blad3', 'blad4', 'blad5'],
    nuggets: ['De F is de eerste letter. Dan komt de letter van bladzijde 1.', 'Leg de letters op volgorde: kaft, 1, 2, 3, 4, 5.', 'Het is een naam. Hij begint met FLO.'],
    scene: 'kasteel',
    intro: [
      { cues: [{ light: true }, { in: 'hero', at: 18, from: 'left' }, { in: 'spekkie', at: 31, from: 'left' }, { in: 'karamel', at: 48, from: 'left' }], who: 'spekkie', text: 'Op de deur staat: “Hier woon ik. Typ mijn naam.”' },
      { cues: [{ act: 'karamel', do: 'shake' }], who: 'karamel', text: 'Zijn naam! Die heb ik nooit gevraagd.' },
      { cues: [{ prop: '📕', at: 64 }, { act: 'spekkie', do: 'jump' }], who: 'spekkie', text: 'Kijk naar de gouden letters. En naar de nummers!' },
    ],
    outro: [
      { cues: [{ light: true }, { in: 'hero', at: 18 }, { in: 'spekkie', at: 31 }, { in: 'karamel', at: 78 }, { act: 'karamel', do: 'jump' }], who: 'karamel', text: 'Florus! Hij heet Florus!' },
      { cues: [{ clear: true }, { prop: '💌', at: 60 }], who: 'karamel', text: 'Ik schrijf hem een brief. Met zijn naam erop!' },
      { cues: [{ light: false }, { quake: true }, { act: 'spekkie', do: 'shake' }], who: 'spekkie', text: 'Hoor je dat? Er bromt iets. Iets heel groots!' },
    ],
    clue: 'naam',
  },
  {
    id: 'w4-baas', game: 'boss', title: 'De Brombui', at: [91, 54],
    goal: 'Spring, buk en kietel hem! Bliksem? Zweef omhoog en kies waar je landt.',
    newKeys: '', words: BOSS,
    boss: { who: 'bui', health: 17, phases: [['spit', 'bolt'], ['bolt', 'swoop']], burst: ['hi', 'he', 'ei', 'je'] },
    scene: 'storm',
    intro: [
      { cues: [{ light: false }, { in: 'hero', at: 16, from: 'left' }, { in: 'spekkie', at: 29, from: 'left' }, { in: 'mol', at: 43, from: 'left' }, { quake: true }, { grey: 'bui', on: true }, { in: 'bui', at: 80, from: 'right' }], who: 'bui', text: 'BROM! Ik huil NIET! Grote wolken huilen nooit!' },
      { cues: [{ act: 'spekkie', do: 'shake' }], who: 'spekkie', text: 'Hij is niet boos. Hij zit vol tranen!' },
      { cues: [{ act: 'mol', do: 'jump' }, { prop: '🎈', at: 58 }], who: 'mol', text: 'Kietel hem! Komt er bliksem? Pak een ballon!' },
    ],
    outro: [
      { cues: [{ light: false }, { in: 'hero', at: 12 }, { in: 'spekkie', at: 23 }, { in: 'mol', at: 34 }, { grey: 'bui', on: true }, { in: 'bui', at: 84 }, { act: 'bui', do: 'shake' }], who: 'bui', text: 'Hihi! Haha! O nee... nu huil ik tóch!' },
      { cues: [{ light: true }, { grey: 'bui', on: false }, { act: 'bui', do: 'grow' }, { prop: '🌈', at: 46 }, { prop: '📜', at: 59 }, { act: 'hero', do: 'spin' }], who: 'bui', text: 'Dat lucht op! Hier, een stuk van het recept. Nog maar twee!' },
      { cues: [{ clear: true }, { out: 'mol', to: 'left' }, { in: 'karamel', at: 42, from: 'up' }, { prop: '💌', at: 58 }], who: 'karamel', text: 'Lieve wolk, blaas jij mijn brief naar Florus?' },
      { cues: [{ act: 'bui', do: 'grow' }, { clear: true }, { quake: true }, { prop: '📄', at: 58 }, { act: 'spekkie', do: 'jump' }], who: 'spekkie', text: 'Antwoord! “Zoek mij NIET in het Droplabyrint.” Oeps!' },
    ],
    clue: 'antwoord',
  },
];

/** The icon of a page is its golden letter; the titles hold the order. Together with the F on the cover: FLORUS. */
export const CLUES4: Record<string, Clue> = {
  blad1: { icon: 'L', title: 'Bladzijde 1', text: '“Lekker! Ik proefde vandaag wel honderd taarten. Ik heb het leukste werk van de wereld.”' },
  blad2: { icon: 'O', title: 'Bladzijde 2', text: '“O, wat maakt Dora lekkere taart! Zou ze weten hoe ik heet?”' },
  blad3: { icon: 'R', title: 'Bladzijde 3', text: '“Raar! Mijn honing smaakt naar niets. Morgen is het vast weer over.”' },
  blad4: { icon: 'U', title: 'Bladzijde 4', text: '“Uren geproefd. Zoet, zout, zuur: ik proef niets. Nu moet ik weg uit de fabriek.”' },
  blad5: { icon: 'S', title: 'Bladzijde 5', text: '“Soms denk ik: met het Recept van Duizend Smaken kan ik weer proeven.”' },
  naam: { icon: '🏷️', title: 'Een naamkaartje', text: '“Florus Grijs, proever.” Nu weten we hoe de dief heet. Maar is hij wel zo gemeen?' },
  antwoord: { icon: '✉️', title: 'Een antwoord', text: '“Het is te laat, Dora. Zoek mij NIET in het Droplabyrint.” Oeps! Nu weten we waar hij is.' },
};
