import type { Clue, Stage } from './stage';
import { BUBBLE_NAMES, CALLS, FRIENDS, LEFT_NAMES, RIGHT_NAMES } from './tower';

/** De Toren van Smaken: capitals with Shift, and whole sentences. The end of the story. */

const BOSS = ['spring', 'buk', 'snel', 'gooi', 'stop', 'trek', 'knop', 'draad', 'stekker', 'buis', 'slang', 'lucht', 'vast', 'hoog', 'laag', 'wiel', 'bout', 'vonk', 'klap', 'plof',
  'kracht', 'samen', 'maat', 'durf', 'dapper', 'mixer', 'extra', 'quiz', 'quokka', 'lolly', 'yoghurt', 'curry'];

export const WORLD6: Stage[] = [
  {
    id: 'w6-trein', game: 'trein', title: 'De torentrein', at: [8, 72],
    goal: 'Typ de rails. Een hoofdletter? Druk Shift zacht in en typ de letter!',
    newKeys: '‹', capitals: true, words: ['trein', 'rails', 'wiel', 'stoom', 'berg', 'toren', 'hoog', 'fluit', 'reis', 'spoor', 'klim'], names: LEFT_NAMES, horn: 'Hoi', scene: 'toren',
    intro: [
      { cues: [{ light: true }, { in: 'hero', at: 14, from: 'left' }, { in: 'spekkie', at: 27, from: 'left' }, { in: 'mol', at: 74, from: 'right' }], who: 'mol', text: 'Instappen! Deze trein klimt naar de Toren van Smaken.' },
      { cues: [{ in: 'karamel', at: 48, from: 'left' }], who: 'karamel', text: 'Ik ga mee. Ik wil Florus zelf zien.' },
      { cues: [{ act: 'mol', do: 'jump' }], who: 'mol', text: 'Elk dier heeft een naam. Een naam krijgt een hoofdletter!' },
      { cues: [{ act: 'spekkie', do: 'jump' }], who: 'spekkie', text: 'Linkerpink op Shift. Je hand mag mee, en dan terug naar de F!' },
    ],
    outro: [
      { cues: [{ light: true }, { in: 'hero', at: 14 }, { in: 'spekkie', at: 27 }, { in: 'karamel', at: 44 }, { in: 'mol', at: 84 }], who: 'mol', text: 'Eindstation! Iedereen uitstappen!' },
      { cues: [{ prop: '🚪', at: 64 }, { act: 'karamel', do: 'shake' }], who: 'karamel', text: 'Een bordje bij de deur. Dat is zijn handschrift!' },
    ],
    clue: 'bordje',
  },
  {
    id: 'w6-bellen', game: 'bellen', title: 'De Slurper zuigt!', at: [22, 40],
    goal: 'Typ en red de dieren uit de buizen! Balk vol? Druk op spatie.',
    newKeys: '', capitals: true, words: ['los', 'fijn', 'bel', 'plop', 'lucht', 'snel', 'red', 'pak', 'vlug', 'help', 'zoef', 'hoog', 'kom'], names: BUBBLE_NAMES, scene: 'toren',
    intro: [
      { cues: [{ light: true }, { in: 'hero', at: 16 }, { in: 'spekkie', at: 30 }, { quake: true }], who: 'spekkie', text: 'SLUUURP! Hoor je dat?' },
      { cues: [{ in: 'kleurvlek', at: 78, from: 'right' }], who: 'kleurvlek', text: 'Dat is de Slurper! Hij zuigt alle smaken op. En dieren ook!' },
    ],
    outro: [
      { cues: [{ light: true }, { in: 'hero', at: 14 }, { in: 'spekkie', at: 27 }, { in: 'kleurvlek', at: 82 }], who: 'kleurvlek', text: 'Iedereen is vrij! Maar hij slurpt gewoon door.' },
      { cues: [{ in: 'karamel', at: 44, from: 'left' }, { prop: '⚠️', at: 62 }], who: 'karamel', text: 'Op de buis staat iets. Dat schreef Florus!' },
    ],
    clue: 'buis',
  },
  {
    id: 'w6-trap', game: 'lantaarn', title: 'De donkere trap', at: [36, 68],
    goal: 'Zoek je vrienden in het donker en roep hun naam!',
    newKeys: '›', capitals: true, words: [], names: RIGHT_NAMES, friends: FRIENDS, scene: 'toren',
    intro: [
      { cues: [{ light: true }, { in: 'hero', at: 18 }, { in: 'spekkie', at: 32 }, { light: false }], who: 'spekkie', text: 'Het licht valt uit! Waar is iedereen?' },
      { cues: [{ in: 'drop', at: 78, from: 'right' }, { act: 'drop', do: 'shake' }], who: 'drop', text: 'Hier! Nee, daar! Ik zie mijn eigen neus niet!' },
      { cues: [{ out: 'drop', to: 'right' }, { act: 'spekkie', do: 'jump' }], who: 'spekkie', text: 'Roep hun namen! Rechterpink op Shift, en dan terug naar de J.' },
    ],
    outro: [
      { cues: [{ light: true }, { in: 'hero', at: 14 }, { in: 'spekkie', at: 27 }, { in: 'karamel', at: 62 }, { in: 'drop', at: 84 }], who: 'drop', text: 'Pfoe. Ik was niet bang, hoor. Een klein beetje.' },
      { cues: [{ prop: '💌', at: 46 }, { act: 'karamel', do: 'shake' }], who: 'karamel', text: 'Brieven! Allemaal voor mij. Hij heeft ze nooit verstuurd.' },
      { who: 'spekkie', text: 'Hij wacht op één woord! Dat gaan we hem brengen. Maar welk?' },
    ],
    clue: 'brieven',
  },
  {
    id: 'w6-theater', game: 'theater', title: 'Lachen voor Florus', at: [50, 36],
    goal: 'Typ hele zinnen. Maak Florus aan het lachen!',
    newKeys: '', capitals: true, words: [], audience: 'florus', scene: 'torenkamer',
    intro: [
      { cues: [{ light: true }, { grey: 'florus', on: true }, { in: 'hero', at: 14 }, { in: 'spekkie', at: 27 }, { in: 'mol', at: 42 }, { act: 'spekkie', do: 'jump' }], who: 'spekkie', text: 'Kijk! Er gaat een luikje open. Daar zit iemand!' },
      { cues: [{ in: 'florus', at: 82, from: 'right' }], who: 'florus', text: 'Ga weg. Ik ben niet thuis.' },
      { cues: [{ act: 'mol', do: 'shake' }], who: 'mol', text: 'Hij klinkt verdrietig. Ik weet iets: theater!' },
      { cues: [{ act: 'mol', do: 'jump' }], who: 'mol', text: 'Hele zinnen! Begin met een hoofdletter, eindig met een punt.' },
    ],
    outro: [
      { cues: [{ light: true }, { grey: 'florus', on: true }, { in: 'hero', at: 14 }, { in: 'spekkie', at: 27 }, { in: 'mol', at: 42 }, { in: 'florus', at: 82 }, { act: 'florus', do: 'jump' }], who: 'florus', text: 'Hihi... Nee! Ik lach niet. Echt niet.' },
      { cues: [{ out: 'florus', to: 'right' }, { prop: '🖍️', at: 66 }], who: 'spekkie', text: 'Hij lachte! En hij schoof een tekening onder de deur door.' },
    ],
    clue: 'tekening',
  },
  {
    id: 'w6-deur', game: 'door', title: 'De deur van Florus', at: [64, 66],
    goal: 'Welk woord wil Florus horen? Typ het samen met Dora.',
    newKeys: '', words: [], password: 'sorry', clues: ['bordje', 'brieven', 'tekening'],
    nuggets: ['Je zegt het als je iemand verdriet hebt gedaan.', 'Reiger zei het ook, toen hij de sleutels teruggaf.', 'Het begint met SO en eindigt met RY.'],
    scene: 'torenkamer',
    intro: [
      { cues: [{ light: true }, { in: 'hero', at: 14 }, { in: 'spekkie', at: 27 }, { in: 'karamel', at: 44, from: 'left' }, { prop: '🚪', at: 78 }, { act: 'karamel', do: 'shake' }], who: 'karamel', text: 'Zijn deur. Mijn knieën trillen als pudding.' },
      { who: 'florus', text: 'Zeg het woord dat ik nooit hoorde. Dan gaat de deur open.' },
      { cues: [{ act: 'spekkie', do: 'jump' }], who: 'spekkie', text: 'Wat zou jij willen horen? Kijk naar de aanwijzingen!' },
    ],
    outro: [
      { cues: [{ light: true }, { grey: 'florus', on: true }, { in: 'hero', at: 12 }, { in: 'spekkie', at: 24 }, { in: 'karamel', at: 46 }, { in: 'florus', at: 78, from: 'right' }], who: 'karamel', text: 'Sorry, Florus. Ik stuurde je weg. Dat was niet eerlijk.' },
      { cues: [{ act: 'florus', do: 'shake' }], who: 'florus', text: 'Dank je. Het deed pijn. Maar nu weet je mijn naam!' },
      { who: 'florus', text: 'En ik pakte jullie recept. Daar heb ik spijt van. Sorry!' },
      { cues: [{ go: 'karamel', at: 62 }], who: 'karamel', text: 'Kom mee naar huis, Florus.' },
      { cues: [{ quake: true }, { act: 'florus', do: 'shake' }], who: 'florus', text: 'Dat kan niet! De Slurper... Ik krijg hem niet meer uit!' },
    ],
  },
  {
    id: 'w6-baas', game: 'boss', title: 'De Slurper', at: [78, 34],
    goal: 'Spring en gooi! Zuigt hij? Roep een vriend met een hele zin.',
    newKeys: '', capitals: true, words: BOSS,
    boss: { who: 'slurper', health: 18, phases: [['spit', 'roll'], ['breath'], ['bolt', 'breath'], ['breath']], burst: ['he', 'je', 'ti', 'fi', 'uf'], shields: Object.keys(CALLS), helpers: CALLS },
    scene: 'toren',
    intro: [
      { cues: [{ light: true }, { grey: 'florus', on: true }, { in: 'hero', at: 12, from: 'left' }, { in: 'spekkie', at: 24, from: 'left' }, { in: 'florus', at: 38, from: 'left' }, { in: 'slurper', at: 82, from: 'up' }, { quake: true }], who: 'florus', text: 'Ik wilde alleen iets proeven. Nu slurpt hij alles op!' },
      { cues: [{ act: 'spekkie', do: 'jump' }], who: 'spekkie', text: 'Je bent niet meer alleen. Wij helpen je!' },
      { cues: [{ out: 'florus', to: 'left' }, { in: 'draak', at: 50, from: 'left' }], who: 'draak', text: 'Roep ons maar! Met hoofdletter, komma en punt.' },
    ],
    outro: [
      { cues: [{ light: true }, { grey: 'florus', on: true }, { in: 'hero', at: 10 }, { in: 'florus', at: 26 }, { in: 'blijkolos', at: 51 }, { in: 'slurper', at: 79 }, { act: 'slurper', do: 'grow' }], who: 'slurper', text: 'SLUUU... BUUUURP!' },
      { cues: [{ act: 'slurper', do: 'faint' }, { act: 'florus', do: 'jump' }], who: 'florus', text: 'De stekker is eruit! Alle smaken zijn weer vrij!' },
      { cues: [{ act: 'blijkolos', do: 'jump' }], who: 'blijkolos', text: 'Mmm! Ik proef weer kauwgom!' },
      { cues: [{ act: 'florus', do: 'shake' }], who: 'florus', text: 'Fijn voor jullie. Maar ik proef nog steeds niets.' },
      { cues: [{ out: 'blijkolos', to: 'left' }, { prop: '📜', at: 50 }], who: 'florus', text: 'Hier, het laatste stuk. Kijk zelf maar wat er staat...' },
    ],
    clue: 'zesde',
  },
  {
    id: 'w6-recept', game: 'recept', title: 'Smaak duizend', at: [92, 62],
    goal: 'Bedenk je eigen smaak. Alles mag! Zet een punt als een zin klaar is.',
    newKeys: '', capitals: true, words: [], scene: 'torenkamer', outroScene: 'hal',
    intro: [
      { cues: [{ light: true }, { grey: 'florus', on: true }, { in: 'hero', at: 14 }, { in: 'spekkie', at: 27 }, { in: 'karamel', at: 62 }, { in: 'florus', at: 84 }, { prop: '📜', at: 45 }], who: 'karamel', text: 'Zes stukken! Het past! Maar... smaak 1000 is leeg.' },
      { who: 'florus', text: 'Ik proefde er 999. Deze bestaat nog niet.' },
      { cues: [{ act: 'spekkie', do: 'jump' }], who: 'spekkie', text: 'Dan bedenken wij hem! Jij kunt het, held. Alles mag!' },
    ],
    outro: [
      { cues: [{ light: true }, { in: 'hero', at: 45, from: 'up' }, { in: 'florus', at: 60 }, { in: 'karamel', at: 75 }, { in: 'spekkie', at: 33 }, { act: 'florus', do: 'spin' }], who: 'florus', text: 'Alles smaakt weer! Dank je wel, held!' },
      { cues: [{ act: 'karamel', do: 'jump' }], who: 'karamel', text: 'Kom je weer bij ons werken? Als meesterproever?' },
      { cues: [{ act: 'florus', do: 'jump' }], who: 'florus', text: 'Graag! En ik lust nog wel duizend nieuwe smaken.' },
      { cues: [{ in: 'poes', at: 90, from: 'right' }, { in: 'drop', at: 22, from: 'left' }, { in: 'mol', at: 10, from: 'left' }, { act: 'karamel', do: 'jump' }, { act: 'poes', do: 'spin' }], who: 'spekkie', text: 'Feest! Kijk, iedereen is er. Zelfs Poes danst!' },
      { cues: [{ act: 'hero', do: 'spin' }, { act: 'drop', do: 'jump' }, { act: 'mol', do: 'jump' }], who: 'spekkie', text: 'En jij bent nu onze smaakmaker. Voor altijd.' },
    ],
    clue: 'goudenlepel',
  },
];

export const CLUES6: Record<string, Clue> = {
  bordje: { icon: '🚪', title: 'Een bordje', text: '“Niemand mag naar binnen. Behalve wie het ene woord zegt dat ik nooit hoorde.”' },
  buis: { icon: '⚠️', title: 'Een warme buis', text: '“Pas op! Stopt niet vanzelf.” Iemand heeft er met potlood onder gezet: “Help.”' },
  brieven: { icon: '💌', title: 'Brieven zonder postzegel', text: '“Lieve Dora, ik wacht op één woordje van jou. Vandaag kwam het weer niet.”' },
  tekening: { icon: '🖍️', title: 'Een tekening', text: 'Dora en Florus geven elkaar een hand. Eronder staat: “Met één woord is het weer goed.”' },
  zesde: { icon: '📜', title: 'Het zesde stuk', text: '“Smaak 1000: ...” De rest is leeg. Deze smaak bestaat nog niet!' },
  goudenlepel: { icon: '🥄', title: 'De gouden lepel', text: 'Van Florus, voor jou. Op de steel staat geen F, maar jouw eigen letter.' },
};
