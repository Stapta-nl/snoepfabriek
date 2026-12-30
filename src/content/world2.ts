import type { Clue, Stage } from './stage';

/** Letters of world 1 plus E and N. */
const EN = [
  'en', 'de', 'een', 'eend', 'nek', 'land', 'snel', 'fles', 'deken', 'elf', 'dansen', 'alles', 'jas', 'kan', 'nee', 'naald',
  'laden', 'slee', 'laken', 'eland', 'kleed', 'fee', 'jassen', 'ananas', 'klas', 'denken', 'kans', 'neef',
];
/** Plus I and R. */
const IR = [
  'ik', 'is', 'in', 'drie', 'dier', 'lied', 'rijk', 'niks', 'kikker', 'krekel', 'lekker', 'rij', 'fris', 'raar', 'anders',
  'klein', 'eiland', 'reis', 'ijs', 'draak', 'fijn', 'iedereen', 'kersen', 'jij', 'rare', 'rennen',
];
/** Plus G and H. Mostly words where the hands take turns. */
const GH = [
  'halen', 'haken', 'hek', 'heks', 'held', 'ring', 'regen', 'egel', 'hagel', 'hengel', 'haring', 'hangen', 'slang', 'graag',
  'jager', 'jarig', 'giraf', 'gans', 'hij', 'hand', 'geel', 'gek', 'lang', 'hark', 'engel', 'haas', 'jas', 'fles',
];

export const WORLD2: Stage[] = [
  {
    id: 'w2-lelies', game: 'sprong', title: 'De leliesprong', at: [8, 60],
    goal: 'Kies een blad en typ het woord. Spring naar de overkant!',
    newKeys: 'en', words: EN, scene: 'steiger',
    intro: [
      { cues: [{ light: true }, { in: 'hero', at: 20, from: 'left' }, { in: 'spekkie', at: 34, from: 'left' }, { quake: true }], who: 'spekkie', text: 'Land in zicht! Het Limonademoeras!' },
      { cues: [{ in: 'drop', at: 74, from: 'right' }], who: 'spekkie', text: 'Drop? Wat doe jij hier?' },
      { cues: [{ act: 'drop', do: 'shake' }], who: 'drop', text: 'Ik? Niks! Ik zoek ook niks. Helemaal niks.' },
      { cues: [{ out: 'drop', to: 'right' }, { act: 'spekkie', do: 'jump' }], who: 'spekkie', text: 'Raar! Kom, we springen achter hem aan.' },
      { cues: [{ act: 'spekkie', do: 'jump' }], who: 'spekkie', text: 'Hop, en terug naar je plek. Dat doen je vingers ook!' },
    ],
    outro: [
      { cues: [{ light: true }, { in: 'hero', at: 30, from: 'left' }, { in: 'spekkie', at: 46, from: 'left' }, { act: 'hero', do: 'jump' }] },
      { cues: [{ prop: '🪶', at: 66 }, { go: 'spekkie', at: 56 }], who: 'spekkie', text: 'Een lange grijze veer! Van wie is die?' },
    ],
    clue: 'veer',
  },
  {
    id: 'w2-koor', game: 'koor', title: 'Het kikkerkoor', at: [22, 30],
    goal: 'Elke letter is een noot. Typ en laat de kikkers zingen!',
    newKeys: 'ir', words: IR, scene: 'moeras',
    intro: [
      { cues: [{ light: false }, { in: 'hero', at: 18, from: 'left' }, { in: 'spekkie', at: 32, from: 'left' }, { grey: 'kikker', on: true }, { in: 'kikker', at: 72 }] },
      { cues: [{ act: 'kikker', do: 'shake' }], who: 'kikker', text: 'Kw... kw... Ik ben mijn liedje kwijt.' },
      { cues: [{ act: 'spekkie', do: 'jump' }], who: 'spekkie', text: 'Wij maken een nieuw lied! Elke letter klinkt.' },
    ],
    outro: [
      { cues: [{ light: true }, { in: 'hero', at: 22 }, { in: 'spekkie', at: 36 }, { grey: 'kikker', on: false }, { in: 'kikker', at: 72 }, { act: 'kikker', do: 'jump' }], who: 'kikker', text: 'KWAAK! Wat een mooi lied!' },
      { who: 'kikker', text: 'Vannacht was het stil. Er liep iemand met lange poten.' },
    ],
    clue: 'stil',
  },
  {
    id: 'w2-bellen', game: 'bellen', title: 'De bellenredding', at: [36, 62],
    goal: 'Typ en red de dieren uit de bellen! Balk vol? Druk op spatie.',
    newKeys: '', words: [...EN, ...IR].filter((w) => w.length <= 5), scene: 'moeras',
    intro: [
      { cues: [{ light: true }, { in: 'hero', at: 22, from: 'left' }, { in: 'spekkie', at: 36, from: 'left' }, { quake: true }, { prop: '🫧', at: 60 }, { prop: '🫧', at: 78 }] },
      { cues: [{ act: 'spekkie', do: 'shake' }], who: 'spekkie', text: 'De limonade bruist! De dieren zitten vast in bellen!' },
    ],
    outro: [
      { cues: [{ light: true }, { in: 'hero', at: 20 }, { in: 'spekkie', at: 34 }, { in: 'drop', at: 78, from: 'right' }, { prop: '😴', at: 58 }], who: 'spekkie', text: 'Kijk, een slaapmuts! Er staat een D op.' },
      { cues: [{ act: 'drop', do: 'jump' }], who: 'drop', text: 'Dat is mijn muts niet. Echt niet!' },
      { cues: [{ out: 'drop', to: 'right' }, { go: 'spekkie', at: 52 }], who: 'spekkie', text: 'Hmmm. De D van...' },
    ],
    clue: 'muts',
  },
  {
    id: 'w2-brouw', game: 'brouw', title: 'De brouwerij', at: [50, 30],
    goal: 'Brouw je eigen limonade. Alles mag!',
    newKeys: 'gh', words: [], scene: 'brouwerij',
    intro: [
      { cues: [{ light: true }, { in: 'hero', at: 20, from: 'left' }, { in: 'spekkie', at: 34, from: 'left' }, { in: 'karamel', at: 76, from: 'right' }], who: 'karamel', text: 'Mijn oude brouwerij! Maar alle limonade is grijs.' },
      { cues: [{ act: 'karamel', do: 'jump' }], who: 'karamel', text: 'Bedenk jij een nieuwe? Hoe gekker, hoe beter!' },
      { who: 'spekkie', text: 'G en H: een stapje opzij met je wijsvingers.' },
    ],
    outro: [
      { cues: [{ light: true }, { in: 'hero', at: 22 }, { in: 'spekkie', at: 36 }, { in: 'karamel', at: 76 }, { prop: '🍾', at: 56 }, { act: 'karamel', do: 'spin' }], who: 'karamel', text: 'Heerlijk! Die bewaren we in je boek.' },
      { cues: [{ clear: true }, { prop: '📝', at: 56 }, { go: 'spekkie', at: 46 }], who: 'spekkie', text: 'Hé, een briefje achter de ketel...' },
    ],
    clue: 'briefje',
  },
  {
    id: 'w2-lantaarn', game: 'lantaarn', title: 'De donkere steiger', at: [64, 62],
    goal: 'Typ en zoek vier dingen in het donker. Lamp rood? Dan ben je dichtbij!',
    newKeys: '', words: [...GH, ...IR.filter((w) => w.length > 2), 'nek', 'slee'], pieces: ['🗝️', '🥄', '🪶', '🔦'], scene: 'steiger',
    intro: [
      { cues: [{ light: false }, { in: 'hero', at: 22, from: 'left' }, { in: 'spekkie', at: 36, from: 'left' }], who: 'spekkie', text: 'Hier heeft de dief gelopen. Wat is het donker!' },
      { cues: [{ prop: '🏮', at: 56 }], who: 'spekkie', text: 'Rood is warm: dan ben je dichtbij. Blauw is koud.' },
    ],
    outro: [
      { cues: [{ light: true }, { in: 'hero', at: 22 }, { in: 'spekkie', at: 36 }, { prop: '💤', at: 70 }], who: 'spekkie', text: 'Drop sliep! En een dier pakte zijn sleutels!' },
      { cues: [{ clear: true }, { prop: '🐾', at: 66 }], who: 'spekkie', text: 'Maar welk dier? Kom, we gaan ze vragen!' },
    ],
    clue: 'poten',
  },
  {
    id: 'w2-reiger', game: 'wie', title: 'Wie heeft de sleutels?', at: [78, 30],
    goal: 'Lees de hint. Typ de dieren die het NIET zijn.',
    newKeys: '', words: [], clues: ['veer', 'stil', 'poten'], scene: 'moeras',
    intro: [
      { cues: [{ light: true }, { in: 'hero', at: 20, from: 'left' }, { in: 'spekkie', at: 34, from: 'left' }, { in: 'kikker', at: 72 }], who: 'kikker', text: 'Alle dieren zijn er. Eén heeft de sleutels!' },
      { cues: [{ act: 'spekkie', do: 'jump' }], who: 'spekkie', text: 'Stuur weg wie het niet is. Dan blijft de dief over.' },
    ],
    outro: [
      { cues: [{ light: true }, { in: 'hero', at: 14 }, { in: 'spekkie', at: 27 }, { in: 'reiger', at: 50 }, { in: 'drop', at: 82, from: 'right' }, { prop: '🗝️', at: 64 }], who: 'reiger', text: 'Ze blonken zo mooi. Sorry!' },
      { cues: [{ act: 'drop', do: 'shake' }], who: 'drop', text: 'Het is mijn schuld. Ik viel in slaap.' },
      { who: 'drop', text: 'Toen waren mijn sleutels weg. En het recept ook!' },
      { who: 'drop', text: 'Ik was bang dat jullie boos werden.' },
      { cues: [{ go: 'spekkie', at: 34 }], who: 'spekkie', text: 'Boos? Nee! Fijn dat je het zegt. Help je mee?' },
      { cues: [{ act: 'drop', do: 'jump' }, { act: 'hero', do: 'jump' }], who: 'drop', text: 'Graag! Met deze sleutels kan de sluis open.' },
    ],
  },
  {
    id: 'w2-baas', game: 'boss', title: 'De Grote Gorgel', at: [91, 58],
    goal: 'Spring weg, hop over de golven en gooi snoep terug!',
    newKeys: '', words: [...GH, ...IR.filter((w) => w.length > 2)],
    boss: { who: 'gorgel', health: 20, phases: [['spit'], ['wave'], ['spit', 'wave', 'roll']], burst: ['ne', 'ri', 'je', 'fi'] },
    scene: 'moeras',
    intro: [
      { cues: [{ light: false }, { in: 'hero', at: 16, from: 'left' }, { in: 'spekkie', at: 29, from: 'left' }, { in: 'drop', at: 44, from: 'left' }], who: 'drop', text: 'De sluis is open! En ik ben klaarwakker.' },
      { cues: [{ quake: true }, { grey: 'gorgel', on: true }, { in: 'gorgel', at: 80, from: 'right' }], who: 'gorgel', text: 'BLUB! Wie maakt mij wakker?' },
      { cues: [{ act: 'spekkie', do: 'shake' }], who: 'spekkie', text: 'Zie je de schaduw? Spring dan snel weg!' },
    ],
    outro: [
      { cues: [{ light: false }, { in: 'hero', at: 16 }, { in: 'spekkie', at: 29 }, { in: 'drop', at: 43 }, { grey: 'gorgel', on: true }, { in: 'gorgel', at: 80 }, { act: 'gorgel', do: 'shake' }] },
      { cues: [{ light: true }, { grey: 'gorgel', on: false }, { act: 'gorgel', do: 'grow' }, { prop: '🌈', at: 60 }], who: 'gorgel', text: 'BUUUURP! Zo. Dat lucht op!' },
      { cues: [{ clear: true }, { prop: '📜', at: 60 }, { act: 'hero', do: 'spin' }], who: 'gorgel', text: 'Dit papiertje zat in mijn keel. Voor jou!' },
      { cues: [{ act: 'spekkie', do: 'jump' }], who: 'spekkie', text: 'Het tweede stuk van het recept!' },
      { cues: [{ clear: true }, { prop: '🥤', at: 60 }, { act: 'drop', do: 'jump' }, { act: 'hero', do: 'jump' }], who: 'drop', text: 'Feest! Limonade voor iedereen!' },
      { cues: [{ clear: true }, { prop: '🍫', at: 60 }, { go: 'spekkie', at: 34 }], who: 'spekkie', text: 'Wacht... hier hangt nog iets. Wie is toch die F?' },
    ],
    clue: 'schort',
  },
];

export const CLUES2: Record<string, Clue> = {
  veer: { icon: '🪶', title: 'Een lange veer', text: 'Grijs, en langer dan je hand. Die is niet van een eend.' },
  stil: { icon: '🤫', title: 'De stille nacht', text: 'Geen kikker kwaakte vannacht. Ze waren bang voor iets met lange poten.' },
  muts: { icon: '😴', title: 'Een slaapmuts', text: 'Er staat een D op. Wie slaapt er buiten, bij de steiger?' },
  briefje: { icon: '📝', title: 'Een briefje', text: '“Proeft naar niets. Alweer niets. - F.” Net als de letter op de proeflepel!' },
  poten: { icon: '🐾', title: 'Pootafdrukken', text: 'Drie dunne tenen, en heel grote stappen. Dit dier heeft lange poten.' },
  schort: { icon: '🍫', title: 'Een stukje schort', text: 'Er zit chocola op, nog warm. En er staat een F op. Dora weet vast meer!' },
};
