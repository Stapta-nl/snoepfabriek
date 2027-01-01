import { t } from './nl';
import type { Stage } from './stage';

/** A word for the code door, with a riddle and a clearer hint. */
export type Riddle = [word: string, riddle: string, hint: string];

/**
 * For playing the door again, so that it never has the same answer twice in a row.
 * Words of 3 to 6 letters that every child knows. Never add the password of a room in the story.
 */
export const RIDDLES: Riddle[] = [
  // Letters of world 1.
  ['slak', 'Ik neem mijn huis overal mee naartoe.', 'Ik ben heel langzaam en laat een spoor van slijm achter.'],
  ['kaas', 'Ik ben geel en soms zit ik vol gaten.', 'In tekenfilms zijn muizen dol op mij. Jij eet mij op brood.'],
  ['klas', 'Elke schooldag zit je in mij.', 'Ik zit vol kinderen, met een juf of meester erbij.'],
  ['sjaal', 'In de winter draai je mij om je heen.', 'Ik ben lang en houd je nek warm.'],
  ['kassa', 'In de winkel zeg ik steeds: piep!', 'Bij mij betaal je de boodschappen.'],
  ['dak', 'Ik lig boven op je huis.', 'Zonder mij regent het binnen.'],
  ['jas', 'Ik hang aan de kapstok.', 'Je trekt mij aan als het koud is.'],
  ['das', 'Ik ben een dier met een zwart-wit gestreepte kop.', 'Ik woon onder de grond. Ik heet net als iets dat opa soms om zijn nek draagt.'],
  // Letters of world 2.
  ['kikker', 'Eerst heb ik een staart. Later heb ik vier poten.', 'Ik ben groen, ik spring en ik kwaak.'],
  ['slang', 'Ik heb geen poten. En soms trek ik mijn hele vel uit!', 'Ik ben lang en dun, en ik sis.'],
  ['regen', 'Ik val uit de lucht en tik op je raam.', 'Van mij word je nat. Neem een paraplu mee!'],
  ['egel', 'Als ik bang ben, word ik een bal.', 'Ik heb een rug vol stekels.'],
  ['giraf', 'Ik kan zo bij jou naar binnen kijken. Ook boven!', 'Ik ben een dier met een heel lange nek.'],
  ['ladder', 'Met mij kom je hogerop.', 'Ik heb veel treden. Je zet mij tegen de muur.'],
  ['ridder', 'Mijn kleren zijn van ijzer.', 'Ik woon in een kasteel en rijd op een paard.'],
  ['hengel', 'Ik sta urenlang stil aan de waterkant.', 'Met mij vang je een vis.'],
  ['anker', 'Ik ben zwaar en ik hang aan een ketting.', 'Ik houd een schip op zijn plek.'],
  ['eiland', 'Ik heb water aan alle kanten, maar ik zwem niet.', 'Piraten verstoppen hun schat op mij.'],
  ['draak', 'Ik besta alleen in verhalen. Pas op, ik ben heet!', 'Ik heb vleugels en ik spuw vuur.'],
  // Letters of world 3.
  ['raket', 'Vijf, vier, drie, twee, één... daar ga ik!', 'Met mij vlieg je naar de ruimte.'],
  ['wolk', 'Ik drijf, maar niet in het water.', 'Ik hang hoog in de lucht. Soms ben ik wit, soms grijs.'],
  ['muis', 'Ik ben een dier, maar ik lig ook naast de computer.', 'Ik piep, en ik ben bang voor de kat.'],
  ['wortel', 'Ik groei onder de grond, met mijn haar erboven.', 'Ik ben oranje. Konijnen zijn dol op mij.'],
  ['koning', 'Ik heb een feestdag in april.', 'Ik draag een kroon.'],
  ['maan', 'Soms ben ik rond, soms ben ik krom.', 'Je ziet mij vooral in de nacht.'],
  ['tomaat', 'Ik zit vaak in de soep en op de pizza.', 'Ik ben rood en rond. Van mij maken ze ketchup.'],
  ['tent', 'Ik ben een huis dat in een tas past.', 'In mij slaap je op de camping.'],
  ['molen', 'Ik zwaai de hele dag met mijn armen.', 'Ik draai door de wind. In Nederland zie je mij vaak.'],
  ['kameel', 'Ik loop door het zand en kan heel lang zonder water.', 'Ik ben een dier met twee bulten.'],
  ['gitaar', 'Ik heb een hals en een buik, maar geen hoofd.', 'Ik maak muziek met zes snaren.'],
  ['sneeuw', 'Ik ben wit en ik val zonder geluid.', 'Van mij maak je een pop met een wortel als neus.'],
  // Letters of world 4.
  ['banaan', 'Ik ben krom en geel.', 'Apen zijn dol op mij. Je moet mij eerst pellen.'],
  ['boek', 'Ik heb een rug, maar geen benen.', 'Ik zit vol bladzijden. Je leest mij.'],
  ['ballon', 'Ik ben vol, maar er zit alleen lucht in mij.', 'Ik hang op feestjes. Prik mij niet lek!'],
  ['spook', 'Ik zeg boe! Maar ik besta niet echt.', 'Ik draag een wit laken en ik zweef.'],
  ['robot', 'Ik ben van metaal en ik word nooit moe.', 'Ik ben een machine die kan lopen en praten.'],
  ['vis', 'Ik slaap met mijn ogen open.', 'Ik woon in het water en ik heb vinnen.'],
  ['zon', 'Overdag ben ik er. ’s Nachts ben ik weg.', 'Ik ben geel en ik maak de hele aarde warm.'],
  ['pizza', 'Ik ben rond, maar ik kom in een vierkante doos.', 'Op mij zitten kaas en tomaat.'],
  ['bezem', 'Ik sta in de kast. Heksen vliegen op mij!', 'Met mij veeg je de vloer.'],
  ['paard', 'Ik slaap vaak staand.', 'Een ridder rijdt op mij. Ik zeg: hinnik!'],
  ['vlag', 'Ik wapper aan een stok.', 'Ik ben rood, wit en blauw.'],
  ['appel', 'Sneeuwwitje nam een hap van mij. Niet slim!', 'Ik ben fruit. Ik ben rood of groen en ik groei aan een boom.'],
  // Letters of world 5.
  ['taxi', 'Ik breng je weg, maar ik ben geen bus.', 'Ik ben een auto. De chauffeur vraagt geld voor de rit.'],
  ['baby', 'Ik heb nog geen tanden en ik kan niet lopen.', 'Ik ben een heel klein mens. Ik huil als ik melk wil.'],
  ['quiz', 'Ik zit vol vragen.', 'Wie bij mij de meeste antwoorden goed heeft, wint.'],
  ['hockey', 'Bij deze sport heb je een stick nodig.', 'Je slaat een harde bal in het doel. Niet met je voet!'],
  ['pixel', 'Ik ben een heel klein vierkantje.', 'Duizenden van mij maken samen het plaatje op je scherm.'],
];

/** Words of this session, so that they only come back when all others have had a turn. */
let used: string[] = [];

/** The same door with a new word that can be typed with `letters`. */
export function withRiddle(stage: Stage, letters: string): Stage {
  const fits = RIDDLES.filter(([word]) => [...word].every((c) => letters.includes(c)));
  let left = fits.filter(([word]) => !used.includes(word));
  if (!left.length) {
    const last = used.at(-1);
    used = [];
    left = fits.filter(([word]) => word !== last);
  }
  const [word, riddle, hint] = left[Math.floor(Math.random() * left.length)]!;
  used.push(word);
  return { ...stage, goal: t.doorGoal, password: word, riddle, clues: undefined, nuggets: [hint, t.doorEnds(word[0]!.toUpperCase(), word.at(-1)!.toUpperCase())] };
}
