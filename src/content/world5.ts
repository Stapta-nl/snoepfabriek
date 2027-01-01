import { TIPTOE } from './labyrinth';
import type { Clue, Stage } from './stage';

/**
 * No Y next to N, U or M and no C next to E: one finger jumping two rows. Real words with a Q are rare, so spells and
 * made-up names carry that letter; never spell a real word with Q that is written with KW.
 */
const XY = [
  'taxi', 'exit', 'boxer', 'boxen', 'mixer', 'mixen', 'extra', 'expert', 'luxe', 'pixel', 'relax', 'axolotl', 'saxofoon', 'reflex', 'textiel',
  'baby', 'hobby', 'party', 'teddy', 'yoga', 'yoghurt', 'yeti', 'hockey', 'rugby', 'happy', 'puppy', 'cowboy', 'typen', 'jury', 'spray', 'hyena', 'lolly',
  'links', 'hoek', 'kelder', 'gang', 'deur', 'spoor', 'donker', 'kruis', 'lamp',
];
const RACE = [
  'box', 'sax', 'mix', 'wax', 'yak', 'boy', 'typ', 'taxi', 'exit', 'pixel', 'extra', 'relax', 'boxen', 'mixen', 'baby', 'yeti', 'jury', 'yoga', 'hobby', 'party', 'rugby',
  'gas', 'bocht', 'snel', 'banden', 'stuur', 'motor', 'toeter', 'finish', 'vaart', 'botsen', 'glijden', 'wiel', 'spoor', 'voorop', 'snor', 'plak',
];
/** On the cards: at most four letters, because the label is work enough. */
const JARS = ['quiz', 'quad', 'taxi', 'exit', 'yeti', 'yoga', 'baby', 'jury', 'box', 'wax', 'yak', 'boy', 'typ', 'vis', 'zon', 'bed', 'klok', 'wolk', 'jas', 'roos', 'hut', 'fles'];
/** What is thrown to the Blob: flavours to remember. */
const FLAVOURS = [
  'vanille', 'framboos', 'yoghurt', 'citroen', 'banaan', 'karamel', 'kokos', 'anijs', 'kaneel', 'peper', 'bitter', 'mango', 'kers', 'bosbes', 'peer', 'appel',
  'soep', 'friet', 'kerrie', 'curry', 'cola', 'lolly', 'zoet', 'zout', 'zuur', 'honing', 'mix', 'extra', 'taxi', 'exit', 'yoga', 'quiz', 'quad', 'quokka', 'hop', 'spring', 'buk', 'snel', 'glibber', 'plons',
];

export const WORLD5: Stage[] = [
  {
    id: 'w5-doolhof', game: 'doolhof', title: 'De dropgangen', at: [8, 64],
    goal: 'Kies een gang en typ het woord. Volg de roze druppels!',
    newKeys: 'xy', words: XY, scene: 'labyrint',
    intro: [
      { cues: [{ light: false }, { in: 'hero', at: 18, from: 'left' }, { in: 'spekkie', at: 32, from: 'left' }], who: 'spekkie', text: 'Wat is het hier donker. En plakkerig!' },
      { cues: [{ light: true }, { in: 'drop', at: 76, from: 'right' }], who: 'drop', text: 'Hier ben ik geboren! Mijn oma maakte deze gangen.' },
      { cues: [{ act: 'drop', do: 'shake' }], who: 'drop', text: 'Maar alles is nu grijs. Ik weet de weg niet meer.' },
      { cues: [{ prop: '💧', at: 54 }, { act: 'spekkie', do: 'jump' }], who: 'spekkie', text: 'Kijk, roze druppels! Die volgen we.' },
      { who: 'spekkie', text: 'X: linkerringvinger omlaag. Y: rechterwijsvinger schuin omhoog.' },
    ],
    outro: [
      { cues: [{ light: true }, { in: 'hero', at: 18 }, { in: 'spekkie', at: 32 }, { in: 'drop', at: 76 }, { prop: '🏷️', at: 54 }], who: 'spekkie', text: 'Een leeg potje! Er zit nog een etiket op.' },
      { cues: [{ light: false }, { act: 'drop', do: 'shake' }, { in: 'vlek', at: 54, from: 'right' }], who: 'drop', text: 'Sst! Daar glibbert iets. De Grijze Vlek!' },
    ],
    clue: 'etiket',
  },
  {
    id: 'w5-race', game: 'kart', title: 'Achter de Vlek aan', at: [22, 34],
    goal: 'Typ en race achter de Vlek aan! Goud woord zonder fout? Verrassing!',
    newKeys: '', words: RACE, target: 80, scene: 'labyrint',
    intro: [
      { cues: [{ light: true }, { in: 'vlek', at: 60 }, { in: 'hero', at: 16, from: 'left' }, { in: 'spekkie', at: 30, from: 'left' }, { out: 'vlek', to: 'right' }], who: 'spekkie', text: 'Hij gaat ervandoor! Snel, in de dropkart!' },
      { cues: [{ prop: '🏎️', at: 50 }, { in: 'drop', at: 74, from: 'right' }, { act: 'drop', do: 'jump' }], who: 'drop', text: 'Ik duw wel. Drie, twee, één... hup!' },
    ],
    outro: [
      { cues: [{ light: true }, { in: 'hero', at: 18 }, { in: 'spekkie', at: 32 }, { in: 'drop', at: 78 }], who: 'spekkie', text: 'Weg is hij! Maar hij liet een druppel vallen.' },
      { cues: [{ prop: '💧', at: 55 }, { prop: '🍓', at: 64 }, { act: 'drop', do: 'jump' }], who: 'drop', text: 'Die ruikt naar aardbei! Een vlek die lekker ruikt?' },
    ],
    clue: 'druppel',
  },
  {
    id: 'w5-brouw', game: 'brouw', title: 'De losmaakdrank', at: [36, 64],
    goal: 'Maak een drank die alles losmaakt. Roer met een gekke spreuk!',
    newKeys: 'q', words: [], potion: true, scene: 'dropkelder',
    intro: [
      { cues: [{ light: true }, { in: 'hero', at: 18, from: 'left' }, { in: 'spekkie', at: 34, from: 'left' }, { in: 'drop', at: 78, from: 'right' }, { act: 'spekkie', do: 'shake' }], who: 'spekkie', text: 'Help! Mijn voeten zitten vast in de drop!' },
      { cues: [{ prop: '📗', at: 58 }], who: 'drop', text: 'Oma had een losmaakdrank. Met een gekke spreuk!' },
      { who: 'spekkie', text: 'Q: linkerpink omhoog. Na de Q komt bijna altijd een U.' },
    ],
    outro: [
      { cues: [{ light: true }, { in: 'hero', at: 18 }, { in: 'spekkie', at: 34 }, { in: 'drop', at: 78 }, { act: 'spekkie', do: 'jump' }], who: 'spekkie', text: 'Plop! Ik ben los! En ik moet lachen als een quokka.' },
      { cues: [{ act: 'drop', do: 'jump' }], who: 'drop', text: 'Een quokka? O ja, dat diertje dat altijd lacht!' },
      { cues: [{ prop: '📜', at: 56 }], who: 'spekkie', text: 'Achter de ketel hangt een lijst. Heel lang. Van Florus!' },
    ],
    clue: 'lijst',
  },
  {
    id: 'w5-sluip', game: 'sluip', title: 'Sst, de poes slaapt', at: [50, 32],
    goal: 'Sluip langs de poes. Komma: even stil. Punt: je bent er!',
    newKeys: ',.', words: [], sentences: TIPTOE, scene: 'labyrint',
    intro: [
      { cues: [{ light: true }, { in: 'slaappoes', at: 80 }, { in: 'hero', at: 14, from: 'left' }, { in: 'spekkie', at: 27, from: 'left' }, { in: 'drop', at: 42, from: 'left' }], who: 'drop', text: 'Stop! Daar slaapt een poes. Een heel grote poes.' },
      { who: 'spekkie', text: 'We sluipen! Bij een komma staan we even stil.' },
      { cues: [{ act: 'spekkie', do: 'jump' }], who: 'spekkie', text: 'En bij een punt zijn we veilig.' },
      { who: 'spekkie', text: 'Komma: rechtermiddelvinger omlaag. Punt: rechterringvinger omlaag.' },
    ],
    outro: [
      { cues: [{ light: true }, { in: 'slaappoes', at: 78 }, { in: 'hero', at: 14 }, { in: 'spekkie', at: 27 }, { in: 'drop', at: 42 }, { turn: 'slaappoes', into: 'poes' }, { act: 'spekkie', do: 'shake' }], who: 'spekkie', text: 'Gelukt! O nee... ze is tóch wakker.' },
      { cues: [{ go: 'poes', at: 60 }, { act: 'poes', do: 'jump' }], who: 'poes', text: 'Miauw? Prrrrr.' },
      { cues: [{ prop: '🐾', at: 82 }], who: 'drop', text: 'Ze wil alleen een aai! Er hangt iets aan haar halsband.' },
    ],
    clue: 'halsband',
  },
  {
    id: 'w5-potjes', game: 'tweeling', title: 'De lege potjes', at: [64, 62],
    goal: 'Zoek twee dezelfde potjes. Schrijf dan het etiket!',
    newKeys: '', words: JARS, labels: true, scene: 'dropkelder',
    intro: [
      { cues: [{ light: true }, { in: 'hero', at: 16, from: 'left' }, { in: 'spekkie', at: 30, from: 'left' }, { in: 'drop', at: 78, from: 'right' }], who: 'spekkie', text: 'Een kast vol potjes! Allemaal grijs en leeg.' },
      { cues: [{ act: 'drop', do: 'jump' }], who: 'drop', text: 'Zoek de tweelingen. Dan weten we wat erin zat!' },
      { cues: [{ prop: '🏷️', at: 54 }], who: 'spekkie', text: 'Schrijf het op het etiket. Dan vergeet niemand het meer.' },
    ],
    outro: [
      { cues: [{ light: true }, { in: 'hero', at: 16 }, { in: 'spekkie', at: 30 }, { in: 'drop', at: 74 }, { prop: '🍯', at: 46 }, { prop: '🍋', at: 54 }, { prop: '🌶️', at: 62 }], who: 'drop', text: 'Honing, citroen, peper. Het staat er weer op!' },
      { cues: [{ light: false }, { in: 'vlek', at: 92, from: 'right' }], who: 'vlek', text: 'Snif...' },
      { cues: [{ out: 'vlek', to: 'right' }, { act: 'spekkie', do: 'jump' }], who: 'spekkie', text: 'Hoorde je dat? Er huilt iemand achter die deur!' },
    ],
    clue: 'potjes',
  },
  {
    id: 'w5-deur', game: 'door', title: 'De deur van de Vlek', at: [78, 32],
    goal: 'Maak de zin af: “Ik ben gemaakt van vergeten ...”',
    newKeys: '', words: [], password: 'smaken', clues: ['etiket', 'druppel', 'potjes'],
    nuggets: ['Zoet is er één. Zout en zuur ook.', 'Je proeft ze met je tong. In het recept staan er duizend!', 'Het begint met SM en eindigt met EN.'],
    scene: 'deur',
    intro: [
      { cues: [{ light: true }, { in: 'hero', at: 16, from: 'left' }, { in: 'spekkie', at: 30, from: 'left' }, { in: 'drop', at: 46, from: 'left' }], who: 'spekkie', text: 'Op de deur staat: “Ik ben gemaakt van vergeten ...”' },
      { cues: [{ prop: '🧦', at: 62 }], who: 'drop', text: 'Vergeten wat? Vergeten sokken?' },
      { cues: [{ clear: true }, { prop: '💧', at: 62 }], who: 'spekkie', text: 'Denk aan de druppel. En aan de lege potjes!' },
    ],
    outro: [
      { cues: [{ light: true }, { in: 'hero', at: 16 }, { in: 'spekkie', at: 29 }, { in: 'drop', at: 43 }, { in: 'vlek', at: 80 }, { act: 'spekkie', do: 'jump' }], who: 'spekkie', text: 'Smaken! De Vlek is gemaakt van vergeten smaken!' },
      { cues: [{ act: 'vlek', do: 'shake' }], who: 'vlek', text: 'Niemand... proeft... mij.' },
      { who: 'drop', text: 'Hij is niet gemeen. Hij is verdrietig!' },
      { cues: [{ quake: true }, { act: 'vlek', do: 'grow' }], who: 'spekkie', text: 'Hij groeit! Hij wordt zo groot als een huis!' },
    ],
    clue: 'vlekgeheim',
  },
  {
    id: 'w5-baas', game: 'boss', title: 'De Grote Grijze Vlek', at: [91, 58],
    goal: 'Geef de Vlek zijn smaken terug! Komt er mist? Typ iets liefs.',
    newKeys: '', words: FLAVOURS,
    boss: {
      who: 'vlek', health: 16, phases: [['spit', 'roll'], ['breath'], ['breath', 'spit', 'wave']], burst: ['he', 'je', 'ti', 'ei', 'fi'],
      shields: ['kom maar, we zijn er.', 'rustig, het is goed.', 'wij horen je, vlek.', 'jij bent lief, hoor.', 'wacht, we helpen je.', 'fijn, je bent er.', 'huil maar, dat mag.', 'kijk, je kleurt.'],
    },
    scene: 'labyrint',
    intro: [
      { cues: [{ light: false }, { in: 'hero', at: 14, from: 'left' }, { in: 'spekkie', at: 27, from: 'left' }, { in: 'drop', at: 41, from: 'left' }, { quake: true }, { in: 'huilvlek', at: 80, from: 'right' }], who: 'huilvlek', text: 'BLUBBER! Iedereen is mij vergeten!' },
      { cues: [{ act: 'spekkie', do: 'jump' }, { prop: '🍓', at: 56 }], who: 'spekkie', text: 'Gooi smaken naar hem! Dan weet hij weer wie hij is.' },
      { who: 'drop', text: 'Komt er mist? Typ iets liefs. Met komma en punt!' },
    ],
    outro: [
      { cues: [{ light: false }, { in: 'hero', at: 14 }, { in: 'spekkie', at: 27 }, { in: 'drop', at: 41 }, { in: 'huilvlek', at: 80 }], who: 'huilvlek', text: 'Aardbei... honing... Ik weet het weer!' },
      { cues: [{ light: true }, { turn: 'huilvlek', into: 'kleurvlek' }, { act: 'kleurvlek', do: 'grow' }, { act: 'hero', do: 'spin' }], who: 'kleurvlek', text: 'Ik ben alle smaken die Florus niet meer proefde.' },
      { cues: [{ act: 'spekkie', do: 'jump' }], who: 'spekkie', text: 'Wat ben je mooi! Ga je met ons mee?' },
      { cues: [{ prop: '📜', at: 58 }, { act: 'kleurvlek', do: 'jump' }], who: 'kleurvlek', text: 'Graag! Hier, een stuk van het recept. Nog maar één!' },
      { cues: [{ clear: true }, { prop: '📐', at: 58 }], who: 'kleurvlek', text: 'Florus zit in de Toren van Smaken. Hij is heel alleen.' },
    ],
    clue: 'bouwplan',
  },
];

export const CLUES5: Record<string, Clue> = {
  etiket: { icon: '🏷️', title: 'Een oud etiket', text: '“Aardbei. Lekker zoet!” Maar het potje is leeg. Waar is de aardbei gebleven?' },
  druppel: { icon: '💧', title: 'Een roze druppel', text: 'Deze druppel viel van de Vlek. Toch is hij niet grijs, maar roze. En hij ruikt naar aardbei!' },
  lijst: { icon: '📜', title: 'De lijst van Florus', text: '“Smaak 998: niets. Smaak 999: niets.” Smaak 1000 heeft hij niet geproefd. Waarom niet?' },
  halsband: { icon: '🐾', title: 'De halsband', text: '“Dit is Poes. Elke dag melk, en een aai. - Florus.” Is hij dan wel een gemene dief?' },
  potjes: { icon: '🍯', title: 'De lege potjes', text: 'Honing, citroen, peper: overal een etiket, maar alle potjes zijn leeg. Wat zat erin?' },
  vlekgeheim: { icon: '☁️', title: 'Het geheim van de Vlek', text: 'De Vlek is gemaakt van alle smaken die Florus niet meer proefde.' },
  bouwplan: { icon: '📐', title: 'Een bouwtekening', text: '“De Slurper. Zuigt alle smaken op. Dan proef ik vast weer iets! - Florus.” Oei...' },
};
