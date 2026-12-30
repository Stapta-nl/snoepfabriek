import type { Tempo } from '../core/profile';
import type { Finger } from '../core/typing';
import type { Speaker } from './world1';

/** All interface text. For another language: make a copy with the same shape. Story text is in world1.ts. */
export const t = {
  title: 'De Snoepfabriek', subtitle: 'en het gestolen recept',
  who: 'Wie gaat er op avontuur?', newPlayer: 'Nieuwe speler', load: 'Speler inladen', stars: 'sterren',
  cantSave: 'Let op: deze browser kan je avontuur niet bewaren. Sla je speler op als bestand via Instellingen.',
  create: 'Maak je held', edit: 'Verander je held', name: 'Naam', namePlaceholder: 'Hoe heet je held?', needName: 'Geef je held eerst een naam.',
  parts: { shape: 'Snoepsoort', color: 'Smaak', eyes: 'Ogen', mouth: 'Mond', hat: 'Hoofd' },
  shuffle: 'Verras me', begin: 'Start het avontuur', save: 'Klaar', back: 'Terug', cancel: 'Annuleren',
  locked: (title: string) => `Verdien eerst de prijs “${title}”`,
  world: 'Wereld', soon: 'Deze werelden worden nog gebouwd', recipe: 'Receptstukken',
  book: 'Speurdersboek', trophies: 'Prijzenkast', hero: 'Mijn held', settings: 'Instellingen', play: 'Spelen',
  clues: 'Aanwijzingen', suspects: 'Wie is wie?', noClue: 'Nog niet gevonden',
  keysTitle: 'Jouw letters', keysHelp: 'Hoe voller de toets, hoe beter je hem kent. Een ster betekent: meester!',
  tempo: 'Tempo', tempos: { rustig: 'Rustig', stoer: 'Stoer', turbo: 'Turbo' } satisfies Record<Tempo, string>,
  keyboard: 'Toetsenbord in beeld', sound: 'Geluid', on: 'Aan', off: 'Uit',
  download: 'Speler opslaan als bestand', downloadHelp: 'Zet het bestand op een andere computer en kies daar “Speler inladen”.',
  parents: 'Voor ouders', telemetry: 'Speelgegevens downloaden',
  telemetryHelp: 'Scores, fouten en speeltijd van alle spelers op deze computer, zonder namen. Er wordt niets verstuurd: jij kiest met wie je het bestand deelt.',
  fun: 'Hoe leuk was dit?', funOptions: ['Saai', 'Oké', 'Geweldig'], thanks: 'Dank je wel!', version: 'Versie',
  switchPlayer: 'Andere speler', remove: 'Speler verwijderen',
  removeAsk: (n: string) => `Weet je zeker dat je ${n} wilt verwijderen? Alle sterren en prijzen zijn dan weg.`,
  replaceAsk: (n: string, now: string, file: string) => `${n} staat al op deze computer (bewaard op ${now}). Vervangen door het bestand van ${file}?`,
  replace: 'Vervangen', badFile: 'Dit bestand is geen speler van De Snoepfabriek.', ok: 'Oké',
  next: 'Verder', nextHint: 'Druk op spatie', skip: 'Overslaan',
  newKeys: 'Nieuwe letters', practise: (finger: string) => `Druk met je ${finger}`, bumps: 'Voel je het streepje? Kijk niet naar je handen!', homeAgain: 'Zet je vingers daarna weer terug op de thuisrij.',
  paused: 'Pauze', resume: 'Verder spelen', toMap: 'Naar de kaart', combo: 'Reeks', pause: 'Pauze',
  won: ['Gelukt!', 'Lekker gewerkt!', 'Super!'], lost: 'Bijna!', lostText: 'Dat was een goede oefening. Probeer het nog eens, rustig aan.',
  correct: 'goed', speed: 'letters per minuut', again: 'Nog een keer', foundClue: 'Aanwijzing gevonden', newTrophy: 'Nieuwe prijs', newHat: 'Nieuw voor je held!',
  starHelp: 'Tip: bij 95% goed krijg je drie sterren. Snelheid telt niet mee.',
  power: 'SPATIE!', you: 'Jij', grey: 'Vlek', mega: 'MEGAPLONS!', dizzy: 'DUIZELIG!', boost: 'TURBO!', gum: 'KAUWGOM!',
  doorHints: ['Dat is het niet. Lees je aanwijzingen nog eens goed.', 'Je zoekt een boot. Een hele smalle!', 'Hij leest hetzelfde van voor naar achter: K A _ A K.'],
  fingers: { lp: 'linkerpink', lr: 'linkerringvinger', lm: 'linkermiddelvinger', li: 'linkerwijsvinger', ri: 'rechterwijsvinger', rm: 'rechtermiddelvinger', rr: 'rechterringvinger', rp: 'rechterpink', th: 'duim' } satisfies Record<Finger, string>,
  speakers: { spekkie: 'Spekkie', karamel: 'Dora Karamel', drop: 'Drop', kolos: 'Kauwgomkolos', briefje: 'Briefje' } satisfies Record<Speaker, string>,
  bios: [
    { who: 'karamel', text: 'Directeur. Heel streng voor snoep, heel lief voor mensen. Zij ontdekte de diefstal.' },
    { who: 'drop', text: 'Nachtwaker. Zegt dat hij wakker was. Of toch niet?' },
    { who: 'spekkie', text: 'Jouw beste maatje. Van spek, en altijd in voor avontuur.' },
  ] as { who: Speaker; text: string }[],
};
