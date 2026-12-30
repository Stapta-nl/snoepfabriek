import type { Clue, Stage } from './stage';

/** Letters of worlds 1 and 2 plus T and U. */
const TU = [
  'uit', 'huis', 'tuin', 'fruit', 'trein', 'tent', 'tijger', 'hut', 'stuk', 'tand', 'juf', 'jurk', 'rust', 'stuur', 'suiker',
  'geluid', 'fluit', 'taart', 'duif', 'tas', 'niet', 'kust', 'tante',
];
/** Short ones for the rain. */
const TU_SHORT = [
  'lus', 'dus', 'ui', 'uil', 'tak', 'tien', 'thuis', 'fee', 'egel', 'ijs', 'kus', 'rits', 'eet', 'heet', 'deur', 'keus', 'saus',
  'test', 'ruit', 'stil', 'duin', 'feest', 'hart', 'nat', 'sla',
];
/** Plus O and W. The bar has its own words; these are for the Speelhal. */
const OW = [
  'woord', 'wonen', 'wie', 'wat', 'weten', 'twee', 'wakker', 'weg', 'wind', 'oor', 'oog', 'ook', 'goed', 'groot', 'groen',
  'hond', 'koe', 'konijn', 'toen', 'rood', 'touw', 'hout', 'koud',
];
/** Plus M, often in the middle or at the end. No M next to U: that is one finger jumping two rows. */
const M = [
  'mama', 'maan', 'mol', 'mooi', 'mond', 'melk', 'morgen', 'modder', 'maken', 'warm', 'worm', 'storm', 'helm', 'film', 'duim', 'ruim',
  'jam', 'oma', 'gom', 'kam', 'stem', 'hamer', 'hamster', 'hommel', 'trommel', 'tomaat', 'dromen', 'wormen',
];
const BOSS = [
  'warm', 'water', 'wind', 'groot', 'goud', 'rood', 'mooi', 'mist', 'maan', 'storm', 'toren', 'trots', 'durf', 'moed', 'wolk',
  'koud', 'heet', 'sneeuw', 'samen', 'stoom', 'winnen', 'tegen', 'hoog', 'kom', 'hart', 'wiel', 'wit', 'weer', 'helm', 'slim',
];

export const WORLD3: Stage[] = [
  {
    id: 'w3-trein', game: 'trein', title: 'De stoomtrein', at: [8, 60],
    goal: 'Typ de rails terug en kies wie er meegaat. Dier op het spoor? Toeter: tuut!',
    newKeys: 'tu', words: TU, scene: 'vulkaan',
    intro: [
      { cues: [{ light: true }, { in: 'hero', at: 20, from: 'left' }, { in: 'spekkie', at: 34, from: 'left' }], who: 'spekkie', text: 'De Chocoladevulkaan! Maar... de rook is grijs.' },
      { cues: [{ in: 'karamel', at: 78, from: 'right' }], who: 'spekkie', text: 'Dora, kijk. Een stukje schort met een F.' },
      { cues: [{ act: 'karamel', do: 'shake' }], who: 'karamel', text: 'Dat schort... dat ken ik. Straks vertel ik het. Echt.' },
      { cues: [{ in: 'mol', at: 56, from: 'up' }], who: 'mol', text: 'Instappen! O nee, de rails zijn weg!' },
      { cues: [{ act: 'mol', do: 'jump' }], who: 'mol', text: 'Typ jij ze terug? Dan toeteren we samen: tuut!' },
      { who: 'spekkie', text: 'T en U: een hopje omhoog met je wijsvingers.' },
    ],
    outro: [
      { cues: [{ light: true }, { in: 'hero', at: 22 }, { in: 'spekkie', at: 36 }, { in: 'mol', at: 76 }, { prop: '🚂', at: 56 }, { act: 'mol', do: 'jump' }] },
      { cues: [{ clear: true }, { prop: '🎫', at: 56 }, { go: 'spekkie', at: 46 }], who: 'spekkie', text: 'Een kaartje onder de bank. Van F!' },
    ],
    clue: 'kaartje',
  },
  {
    id: 'w3-regen', game: 'hap', title: 'De bonbonregen', at: [22, 30],
    goal: 'De vulkaan heeft de hik! Typ en hap de bonbons. Balk vol? Druk op spatie.',
    newKeys: '', words: TU_SHORT, target: 16, scene: 'vulkaan',
    intro: [
      { cues: [{ light: true }, { in: 'hero', at: 22, from: 'left' }, { in: 'spekkie', at: 36, from: 'left' }, { in: 'mol', at: 78 }, { quake: true }, { prop: '🍫', at: 56 }], who: 'mol', text: 'De vulkaan heeft de hik! Alle bonbons vliegen eruit!' },
      { cues: [{ act: 'spekkie', do: 'jump' }], who: 'spekkie', text: 'Hap ze op, voor ze in de lava vallen!' },
    ],
    outro: [
      { cues: [{ light: true }, { in: 'hero', at: 22 }, { in: 'spekkie', at: 36 }, { in: 'mol', at: 78 }, { act: 'hero', do: 'grow' }] },
      { cues: [{ prop: '🐝', at: 58 }, { act: 'mol', do: 'shake' }], who: 'mol', text: 'Een bij? Bijen wonen hier niet. Waar wil hij heen?' },
    ],
    clue: 'gezoem',
  },
  {
    id: 'w3-bonbon', game: 'bonbon', title: 'De bonbonbar', at: [36, 62],
    goal: 'Kijk wat het dier wil. Typ het goede woord!',
    newKeys: 'ow', words: OW, scene: 'mijn',
    intro: [
      { cues: [{ light: true }, { in: 'hero', at: 20, from: 'left' }, { in: 'spekkie', at: 34, from: 'left' }, { in: 'mol', at: 76 }], who: 'mol', text: 'Welkom in mijn bonbonbar! De dieren hebben trek.' },
      { cues: [{ act: 'mol', do: 'jump' }], who: 'mol', text: 'Kijk wat ze willen en zoek het goede woord.' },
      { who: 'spekkie', text: 'W en O: een hopje omhoog met je ringvingers.' },
    ],
    outro: [
      { cues: [{ light: true }, { in: 'hero', at: 18 }, { in: 'spekkie', at: 31 }, { in: 'kikker', at: 54 }, { in: 'mol', at: 80 }, { act: 'kikker', do: 'jump' }], who: 'kikker', text: 'Wow! Zo’n gekke bonbon at ik nog nooit!' },
      { cues: [{ out: 'kikker', to: 'right' }, { prop: '🧾', at: 60 }], who: 'mol', text: 'Eén gast wilde nooit een bonbon. Kijk, zijn bon.' },
    ],
    clue: 'bon',
  },
  {
    id: 'w3-mijn', game: 'lantaarn', title: 'De donkere mijn', at: [50, 30],
    goal: 'Typ en zoek vijf stukjes van een foto. Lamp rood? Dan ben je dichtbij!',
    newKeys: 'm', words: M, pieces: ['🧩', '🧩', '🧩', '🧩', '🧩'], scene: 'mijn',
    intro: [
      { cues: [{ light: false }, { in: 'hero', at: 22, from: 'left' }, { in: 'spekkie', at: 36, from: 'left' }, { in: 'mol', at: 76 }], who: 'mol', text: 'Welkom in mijn mijn! Hier is het altijd nacht.' },
      { cues: [{ prop: '🧩', at: 56 }], who: 'spekkie', text: 'Een stukje van een foto! Waar is de rest?' },
      { who: 'spekkie', text: 'De M: wijsvinger omlaag. En hop, weer terug!' },
    ],
    outro: [
      { cues: [{ light: true }, { in: 'hero', at: 20 }, { in: 'spekkie', at: 34 }, { prop: '🖼️', at: 54 }], who: 'spekkie', text: 'De foto is heel! Dat is Dora. Maar wie staat daar?' },
      { cues: [{ in: 'karamel', at: 80, from: 'right' }, { act: 'karamel', do: 'shake' }], who: 'karamel', text: 'O... die foto. Nu moet ik het echt vertellen.' },
    ],
    clue: 'foto',
  },
  {
    id: 'w3-theater', game: 'theater', title: 'Het gekke theater', at: [64, 62],
    goal: 'Maak gekke zinnen. De dieren spelen ze na!',
    newKeys: '', words: [], scene: 'mijn',
    intro: [
      { cues: [{ light: true }, { in: 'hero', at: 18, from: 'left' }, { in: 'spekkie', at: 31, from: 'left' }, { in: 'karamel', at: 78 }, { in: 'mol', at: 56 }], who: 'karamel', text: 'Ik vind het moeilijk. Ik deed iets dat niet lief was.' },
      { cues: [{ act: 'mol', do: 'jump' }], who: 'mol', text: 'Kom in mijn theater! Eerst lachen, dan vertellen.' },
      { who: 'spekkie', text: 'Typ een gekke zin. De spatie tik je zacht met je duim!' },
    ],
    outro: [
      { cues: [{ light: true }, { in: 'hero', at: 16 }, { in: 'spekkie', at: 29 }, { in: 'karamel', at: 80 }, { act: 'karamel', do: 'jump' }], who: 'karamel', text: 'Haha! Dank je. Nu durf ik het.' },
      { cues: [{ light: false }, { in: 'schim', at: 54 }], who: 'karamel', text: 'Ik had een proever. Hij kon alles proeven.' },
      { cues: [{ grey: 'schim', on: true }], who: 'karamel', text: 'Op een dag proefde hij niets meer. Helemaal niets.' },
      { cues: [{ out: 'schim', to: 'left' }], who: 'karamel', text: 'Toen stuurde ik hem weg. Dat was niet eerlijk.' },
      { cues: [{ light: true }, { act: 'karamel', do: 'shake' }], who: 'karamel', text: 'Zijn naam? Nooit gevraagd. Daar heb ik spijt van.' },
      { cues: [{ go: 'spekkie', at: 54 }, { act: 'spekkie', do: 'jump' }, { act: 'hero', do: 'jump' }], who: 'spekkie', text: 'Fijn dat je het vertelt. We zoeken hem samen!' },
    ],
    clue: 'verhaal',
  },
  {
    id: 'w3-deur', game: 'door', title: 'De proefkamer', at: [78, 30],
    goal: 'Wat vond de proever het lekkerst? Raad het woord!',
    newKeys: '', words: [], password: 'honing', clues: ['kaartje', 'gezoem', 'bon'],
    nuggets: ['Het is goudgeel en plakt. Je eet het op brood.', 'Bijen maken het. Ze vliegen ervoor van bloem naar bloem.', 'Het begint met HO en eindigt met NG.'],
    scene: 'deur',
    intro: [
      { cues: [{ light: true }, { in: 'hero', at: 18, from: 'left' }, { in: 'spekkie', at: 31, from: 'left' }, { in: 'karamel', at: 52 }], who: 'karamel', text: 'Dit was zijn proefkamer. De deur zit op slot.' },
      { cues: [{ act: 'karamel', do: 'shake' }], who: 'karamel', text: 'Het wachtwoord is zijn lievelingssmaak. Die weet ik niet.' },
      { cues: [{ act: 'spekkie', do: 'jump' }], who: 'spekkie', text: 'Wij kunnen het raden! Kijk naar de aanwijzingen.' },
    ],
    outro: [
      { cues: [{ light: true }, { in: 'hero', at: 18 }, { in: 'spekkie', at: 31 }, { in: 'karamel', at: 78 }, { prop: '🍯', at: 56 }], who: 'karamel', text: 'Honing! Had ik het hem maar gevraagd.' },
      { cues: [{ clear: true }, { prop: '🥣', at: 56 }, { go: 'spekkie', at: 44 }], who: 'spekkie', text: 'Allemaal lege potjes. Hij heeft alles geproefd!' },
      { cues: [{ light: false }, { quake: true }, { act: 'spekkie', do: 'shake' }], who: 'spekkie', text: 'De krater! Daar zit iets heel groots!' },
    ],
  },
  {
    id: 'w3-baas', game: 'boss', title: 'De Fonduedraak', at: [91, 58],
    goal: 'Spring, buk en gooi ijs! Vuur? Typ een zin voor een schild.',
    newKeys: '', words: BOSS,
    boss: {
      who: 'draak', health: 18, phases: [['spit', 'swoop'], ['breath'], ['breath', 'spit', 'swoop']], burst: ['tu', 'ut', 'me', 'ti', 'he'],
      shields: ['ik durf dit', 'wij winnen', 'koel het af', 'ijs is koud', 'we gaan door', 'het is te heet', 'ik wil ijs', 'kom maar hier', 'wat een kou', 'dit lukt ons'],
    },
    scene: 'krater',
    intro: [
      { cues: [{ light: false }, { in: 'hero', at: 16, from: 'left' }, { in: 'spekkie', at: 29, from: 'left' }, { in: 'mol', at: 43, from: 'left' }, { quake: true }, { grey: 'draak', on: true }, { in: 'draak', at: 80, from: 'right' }], who: 'draak', text: 'HEET! HEET! Mijn bek staat in brand!' },
      { cues: [{ act: 'spekkie', do: 'jump' }], who: 'spekkie', text: 'Hij is niet boos. Hij heeft het heet! Gooi ijs!' },
      { cues: [{ act: 'mol', do: 'shake' }], who: 'mol', text: 'Komt er vuur? Typ een zin, dan maak je een schild.' },
    ],
    outro: [
      { cues: [{ light: false }, { in: 'hero', at: 16 }, { in: 'spekkie', at: 29 }, { in: 'mol', at: 43 }, { grey: 'draak', on: true }, { in: 'draak', at: 80 }, { act: 'draak', do: 'shake' }] },
      { cues: [{ light: true }, { grey: 'draak', on: false }, { act: 'draak', do: 'grow' }, { prop: '🧊', at: 60 }], who: 'draak', text: 'Aaaah! Lekker koel. Dank je wel!' },
      { cues: [{ clear: true }, { prop: '📜', at: 60 }, { act: 'hero', do: 'spin' }], who: 'draak', text: 'Dit plakte aan mijn staart. Is het van jou?' },
      { cues: [{ act: 'spekkie', do: 'jump' }], who: 'spekkie', text: 'Het derde stuk! We zijn op de helft!' },
      { cues: [{ clear: true }, { out: 'mol', to: 'left' }, { in: 'karamel', at: 48, from: 'up' }], who: 'karamel', text: 'Als ik de proever vind, zeg ik sorry.' },
      { cues: [{ prop: '📕', at: 62 }, { go: 'spekkie', at: 36 }], who: 'spekkie', text: 'Een boek zonder bladzijden. Er staat een F op!' },
    ],
    clue: 'dagboek',
  },
];

export const CLUES3: Record<string, Clue> = {
  kaartje: { icon: '🎫', title: 'Een treinkaartje', text: '“Enkele reis naar de top. Voor F.” Achterop staat: “Mijn lievelingssmaak plakt aan je vingers.”' },
  gezoem: { icon: '🐝', title: 'Een verdwaalde bij', text: 'Een bij, hoog op een vulkaan? Hij vliegt steeds naar dezelfde dichte deur.' },
  bon: { icon: '🧾', title: 'Een oude bon', text: '“Voor F: thee. Graag zoet, maar zonder suiker!” Wat doet hij er dan in?' },
  foto: { icon: '🖼️', title: 'Een oude foto', text: 'Dora lacht. Naast haar staat iemand met een schort en een zilveren lepel. Zijn gezicht is eraf gescheurd.' },
  verhaal: { icon: '🎭', title: 'Het verhaal van Dora', text: 'Haar beste proever proefde niets meer. Zij stuurde hem weg. Waar zou hij nu zijn?' },
  dagboek: { icon: '📕', title: 'Een lege kaft', text: '“Dagboek van F.” De bladzijden zijn weggewaaid. Omhoog, naar de roze wolken!' },
};
