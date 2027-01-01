/**
 * The village of the Bezorgronde (see docs/design.md): who lives there, what can be built, and the words for the rides.
 * Nobody here knows more than world 2, because that is when the village opens. Never rename ids: they are in saves.
 */
export type CustomerId = 'mol' | 'kikker' | 'eend' | 'egel' | 'slak' | 'slang' | 'hagedis' | 'gans' | 'reiger' | 'uil' | 'konijn' | 'vos';
export type OwnBuild = 'brug' | 'vlot' | 'kabelbaan' | 'podium' | 'toeter' | 'tribune' | 'glijbaan' | 'bootje' | 'trapje' | 'bladerdak' | 'paraplu' | 'paddenstoel'
  | 'skateboard' | 'raket' | 'treintje' | 'sjaal' | 'kampvuur' | 'bad' | 'spiegel' | 'zonnelamp' | 'toren' | 'wegwijzer' | 'vuurtoren' | 'luchtballon'
  | 'brievenbus' | 'prikbord' | 'kluis' | 'boomhut' | 'gordijn' | 'hangmat' | 'kas' | 'sproeier' | 'bijenkast' | 'schommel' | 'wip' | 'doel';
export type ExtraBuild = 'lantaarn' | 'vlag' | 'bloemen' | 'bankje' | 'fontein' | 'windmolen';
export type BuildId = OwnBuild | ExtraBuild;

/** `use`: what the customer says about it on the next visit. */
export interface Build { id: BuildId; name: string; use: string }
export interface Customer {
  id: CustomerId;
  name: string;
  /** The first visit; on later visits it is `more`. */
  problem: string;
  more: string;
  builds: Build[];
  /** One question every evening, and the answer on the next visit. */
  stories: { question: string; answer: string }[];
}

export const CUSTOMERS: Customer[] = [
  {
    id: 'mol', name: 'Mol', problem: 'Ik wil naar oma. Maar de beek is veel te breed!', more: 'Oma komt nu ook bij mij. Maak je er iets moois bij?',
    builds: [
      { id: 'brug', name: 'een brug', use: 'Ik ren elke dag over jouw brug naar oma!' },
      { id: 'vlot', name: 'een vlot', use: 'Ik vaar elke dag op jouw vlot naar oma!' },
      { id: 'kabelbaan', name: 'een kabelbaan', use: 'Wiee! Ik zweef elke dag naar oma!' },
    ],
    stories: [
      { question: 'Er ligt iets zachts onder mijn huis. Wat zou het zijn?', answer: 'Weet je nog, dat zachte ding? Het was mijn eigen staart!' },
      { question: 'Ik graaf een nieuwe gang. Waar kom ik uit, denk je?', answer: 'Mijn gang kwam uit in de kelder van de bakker. Lekker!' },
      { question: 'Oma is bijna jarig. Wat zou jij haar geven?', answer: 'Oma kreeg een helm met een lampje. Nu graaft ze mee!' },
    ],
  },
  {
    id: 'kikker', name: 'Kikker', problem: 'Ik zing elke avond. Maar niemand hoort mij!', more: 'Vanavond zing ik een nieuw lied. Maak je er iets bij?',
    builds: [
      { id: 'podium', name: 'een podium', use: 'Elke avond sta ik op jouw podium!' },
      { id: 'toeter', name: 'een reuzentoeter', use: 'Door jouw toeter hoort iedereen mij zingen!' },
      { id: 'tribune', name: 'een tribune', use: 'Jouw tribune zit elke avond vol!' },
    ],
    stories: [
      { question: 'Ik zoek een woord dat rijmt op kikker. Weet jij er een?', answer: 'Ik vond een woord dat rijmt op kikker: dikker! Mijn lied is af.' },
      { question: 'Wie zou er vannacht meezingen? Ik hoorde een stem.', answer: 'Die stem in de nacht? Dat was Uil. Hij zingt best vals!' },
      { question: 'Hoe klinkt een lied zonder woorden, denk je?', answer: 'Mijn lied zonder woorden klinkt zo: kwaak, kwaak, boem!' },
    ],
  },
  {
    id: 'eend', name: 'Eend', problem: 'Mijn kuikens durven het water niet in.', more: 'Mijn kuikens zwemmen nu heel goed. Wat maken we erbij?',
    builds: [
      { id: 'glijbaan', name: 'een glijbaan', use: 'Mijn kuikens glijden de hele dag. Plons!' },
      { id: 'bootje', name: 'een bootje', use: 'Mijn kuikens varen elke dag. Ik zwem erachteraan!' },
      { id: 'trapje', name: 'een trapje', use: 'Tree voor tree gaan mijn kuikens het water in!' },
    ],
    stories: [
      { question: 'Eén kuiken is steeds zoek. Waar zou het zitten?', answer: 'Het kuiken dat zoek was? Het zat de hele tijd op mijn rug!' },
      { question: 'Er drijft een fles in het water. Wat zou erin zitten?', answer: 'In de fles zat een brief. Er stond: hallo, wie ben jij?' },
      { question: 'Hoe noem je een eend die niet nat wil worden?', answer: 'Een eend die niet nat wil worden? Die noem ik Paraplu!' },
    ],
  },
  {
    id: 'egel', name: 'Egel', problem: 'Mijn dak lekt! Ik slaap met een emmer op mijn buik.', more: 'Mijn neefje komt logeren. Maak je er iets leuks bij?',
    builds: [
      { id: 'bladerdak', name: 'een dak van blad', use: 'Ik slaap heerlijk droog onder jouw dak van blad!' },
      { id: 'paraplu', name: 'een reuzenparaplu', use: 'Tik, tik, tik! Onder jouw paraplu blijf ik droog.' },
      { id: 'paddenstoel', name: 'een paddenstoelhuis', use: 'Ik woon nu in een paddenstoel. Zo lekker zacht!' },
    ],
    stories: [
      { question: 'Ik kreeg een pakje, maar het prikt! Wat zou erin zitten?', answer: 'In het pakje dat prikte zat een borstel. Voor mijn stekels!' },
      { question: 'Wat zou ik dromen als ik de hele winter slaap?', answer: 'Ik droomde van een berg pannenkoeken. Ik at ze allemaal op!' },
      { question: 'Er plakt steeds een blaadje op mijn rug. Hoe kan dat?', answer: 'Dat blaadje op mijn rug? Daar woont een rups onder!' },
    ],
  },
  {
    id: 'slak', name: 'Slak', problem: 'Ik kom altijd te laat op het feest.', more: 'Het volgende feest is bij mij! Wat zetten we neer?',
    builds: [
      { id: 'skateboard', name: 'een skateboard', use: 'Ik kom nu altijd op tijd, met jouw skateboard!' },
      { id: 'raket', name: 'een raket', use: 'Ik was er gisteren als eerste. Dankzij jouw raket!' },
      { id: 'treintje', name: 'een treintje', use: 'Tuut! Met jouw treintje kom ik nooit meer te laat.' },
    ],
    stories: [
      { question: 'Ik doe mee aan een wedstrijd. Tegen wie, denk je?', answer: 'De wedstrijd was tegen een steen. Ik heb gewonnen!' },
      { question: 'Wat zou er nog bij passen in mijn huisje?', answer: 'Er past een piano in mijn huisje. Een heel kleine!' },
      { question: 'Iemand volgt mijn glimmende spoor. Wie zou dat zijn?', answer: 'Wie mijn spoor volgde? Mijn zusje. Ze is er bijna!' },
    ],
  },
  {
    id: 'slang', name: 'Slang', problem: 'Brr, koud! Geen sjaal is lang genoeg voor mij.', more: 'Ik heb het nu lekker warm. Wat maken we erbij?',
    builds: [
      { id: 'sjaal', name: 'een heel lange sjaal', use: 'Jouw sjaal past precies. Van kop tot staart!' },
      { id: 'kampvuur', name: 'een kampvuur', use: 'Ik rol mij elke avond op bij jouw vuur.' },
      { id: 'bad', name: 'een warm bad', use: 'Ik lig elke dag in bad. Met heel veel schuim!' },
    ],
    stories: [
      { question: 'Ik zit in de knoop! Hoe kom ik er weer uit?', answer: 'Ik moest zo lachen dat de knoop vanzelf los ging!' },
      { question: 'Hoeveel sokken heeft een slang nodig, denk je?', answer: 'Ik heb maar één sok nodig. Wel een heel lange!' },
      { question: 'Ssst, hoor je dat? Wie sist daar terug?', answer: 'Weet je wie er terug siste? Een lekke band!' },
    ],
  },
  {
    id: 'hagedis', name: 'Hagedis', problem: 'Ik lig graag in de zon. Maar hier is altijd schaduw!', more: 'Het is hier nu heerlijk. Er mag nog iets bij!',
    builds: [
      { id: 'spiegel', name: 'een grote spiegel', use: 'Jouw spiegel maakt van één zon er twee!' },
      { id: 'zonnelamp', name: 'een zonnelamp', use: 'Jouw lamp schijnt zelfs als het regent!' },
      { id: 'toren', name: 'een hoge toren', use: 'Boven op jouw toren schijnt altijd de zon!' },
    ],
    stories: [
      { question: 'Mijn staart is weg! Waar heb ik hem gelaten?', answer: 'Ik heb weer een staart! Er groeide gewoon een nieuwe aan.' },
      { question: 'Waar gaat de zon heen als het avond is?', answer: 'Als het hier nacht is, schijnt de zon aan de andere kant!' },
      { question: 'Er ligt een warm ei bij mijn steen. Van wie is het?', answer: 'Uit het ei kwam mijn nichtje. Ze heet Bliksem!' },
    ],
  },
  {
    id: 'gans', name: 'Gans', problem: 'Ik vlieg altijd verkeerd. Waar woon ik ook alweer?', more: 'Mijn hele familie komt op bezoek. Wat maken we?',
    builds: [
      { id: 'wegwijzer', name: 'een wegwijzer', use: 'Ik kijk op jouw wegwijzer en ik ben zo thuis!' },
      { id: 'vuurtoren', name: 'een vuurtoren', use: 'Ik zie het licht van jouw toren al van ver!' },
      { id: 'luchtballon', name: 'een luchtballon', use: 'Ik zie jouw ballon en ik weet: daar woon ik!' },
    ],
    stories: [
      { question: 'Ik ga op reis. Waar zou jij heen vliegen?', answer: 'Ik ben op reis geweest. Naar de overkant van de vijver!' },
      { question: 'Er zit een briefje aan mijn poot. Van wie?', answer: 'Het briefje was van mijzelf. Er stond: niet vergeten!' },
      { question: 'Waarom vliegen ganzen in een V, denk je?', answer: 'Wij vliegen in een V, want achter een ander vliegt het licht!' },
    ],
  },
  {
    id: 'reiger', name: 'Reiger', problem: 'De wind blaast al mijn post weg. Nooit een brief!', more: 'Ik krijg nu zoveel post! Maak je er iets bij?',
    builds: [
      { id: 'brievenbus', name: 'een brievenbus', use: 'Er zaten negen brieven in jouw brievenbus!' },
      { id: 'prikbord', name: 'een prikbord', use: 'Al mijn brieven hangen op jouw prikbord!' },
      { id: 'kluis', name: 'een kluis', use: 'Mijn brieven liggen veilig in jouw kluis!' },
    ],
    stories: [
      { question: 'Ik kreeg een brief zonder naam. Wie schreef hem?', answer: 'De brief zonder naam kwam van Slak. Hij deed er lang over!' },
      { question: 'Ik schrijf een brief aan de zee. Wat zal ik vragen?', answer: 'De zee schreef terug! Er stond alleen: ruis, ruis.' },
      { question: 'Welk cadeau past er in een envelop?', answer: 'In mijn envelop zat een plat cadeau: een vlieger!' },
    ],
  },
  {
    id: 'uil', name: 'Uil', problem: 'Overdag is het veel te licht. Ik kan niet slapen!', more: 'Ik ben vannacht zo lekker wakker. Wat maken we?',
    builds: [
      { id: 'boomhut', name: 'een boomhut', use: 'In jouw boomhut slaap ik de hele dag!' },
      { id: 'gordijn', name: 'een groot gordijn', use: 'Gordijn dicht, ogen dicht. Ik slaap heerlijk!' },
      { id: 'hangmat', name: 'een hangmat', use: 'Ik val elke dag in slaap in jouw hangmat.' },
    ],
    stories: [
      { question: 'Vannacht viel er een ster. Waar ligt hij nu?', answer: 'De ster lag in de vijver. Kikker past erop!' },
      { question: 'Wat doen jullie eigenlijk als ik slaap?', answer: 'Ik bleef een keer overdag wakker. Wat een herrie!' },
      { question: 'Er brandt licht in het oude huis. Wie is daar?', answer: 'In het oude huis woont een vuurvlieg. Hij leest graag!' },
    ],
  },
  {
    id: 'konijn', name: 'Konijn', problem: 'Er groeit niks in mijn tuin. En ik heb zo’n trek!', more: 'Ik heb nu wortels genoeg! Maken we er iets moois bij?',
    builds: [
      { id: 'kas', name: 'een kas', use: 'In jouw kas groeien wortels zo groot als ik!' },
      { id: 'sproeier', name: 'een sproeier', use: 'Jouw sproeier maakt ook nog regenbogen!' },
      { id: 'bijenkast', name: 'een bijenkast', use: 'De bijen helpen mee. Alles bloeit!' },
    ],
    stories: [
      { question: 'Er is een hap uit mijn wortel. Wie deed dat?', answer: 'Die hap uit mijn wortel? Die nam ik zelf, in mijn slaap!' },
      { question: 'Ik heb een snoepje geplant. Wat komt eruit, denk je?', answer: 'Uit het snoepje groeide een lolly. Echt waar!' },
      { question: 'Over hoeveel emmers kan ik springen, denk je?', answer: 'Ik sprong over drie emmers. Bij de vierde werd ik nat!' },
    ],
  },
  {
    id: 'vos', name: 'Vos', problem: 'Niemand speelt met mij. Ze denken dat ik stiekem ben.', more: 'Ik heb nu zoveel vrienden! Wat maken we erbij?',
    builds: [
      { id: 'schommel', name: 'een schommel', use: 'Elke dag wil er iemand mee schommelen!' },
      { id: 'wip', name: 'een wip', use: 'Op jouw wip ben je nooit alleen!' },
      { id: 'doel', name: 'een doel met een bal', use: 'We voetballen elke dag. Ik ben de keeper!' },
    ],
    stories: [
      { question: 'Ik verstop me. Waar zou jij eerst zoeken?', answer: 'Niemand vond mij! Ik zat achter mijn eigen staart.' },
      { question: 'Er staan kleine pootjes in het zand. Van wie?', answer: 'De pootjes in het zand waren van Egel. Hij danste!' },
      { question: 'Ik heb een geheim. Wat denk je dat het is?', answer: 'Mijn geheim: ik ben bang voor ballonnen. Jij niet?' },
    ],
  },
];

const nice = 'Kijk eens hoe mooi het hier is geworden!';
/** What goes with any house, for later visits. */
export const EXTRAS: Build[] = [
  { id: 'lantaarn', name: 'een lantaarn', use: nice }, { id: 'vlag', name: 'een vlag', use: nice }, { id: 'bloemen', name: 'een bloemenperk', use: nice },
  { id: 'bankje', name: 'een bankje', use: nice }, { id: 'fontein', name: 'een fontein', use: nice }, { id: 'windmolen', name: 'een windmolen', use: nice },
];

export const customerOf = (id: string): Customer | undefined => CUSTOMERS.find((c) => c.id === id);
export const buildsOf = (c: Customer): Build[] => [...c.builds, ...EXTRAS];

/**
 * Common words, for reading and typing in one go. `friendly` in core/lines.ts says which words are too heavy for weak
 * fingers; a test keeps those out of this list.
 */
export const COMMON = `
de het een en in er hij ik je die dan dit dat den eer
deed heel hier hield kind deken eind eigen elke elk geen gek geel geld ding dingen dier dieren denk denken drink drinken eten eerder eerlijk einde eiland
hand handen hard heen heer held helder helft heldin hele herfst hen hert hek heks heb
ijs ijsje idee ieder iedere iedereen jij jager jarig jeugd kijk kijken klein kleine kleren kleed kleden kring krijg krijgen kerk kern keer keren kin kinderen kikker krant knie
land lang lange lade leeg leer leren lees leger leg leggen lig liggen lied lief liefde licht liedje lijn lijf lijkt
neer nee neef negen net niet niets niks nieuw nieuwe nek nichtje
rijden rij rijk ring regen reis rek ren rennen rende riem rest
dag dagen dak dik dikke drie drijf drijven dreef dijk dragen draken
gele gaf gang gangen ging gingen gids grens grijs grijze
haring hark harken hengel hing hinken hangen halen hagel
is iglo inkt ijzer ijzeren
ster stem steen stil stift stijf stof
tien tegen teken tekenen tent tijd tijger tik tikken toen tot tocht toch thee thuis trein trek trui tuin twee
uit uur uil uren
deur dicht duif duim dorp dorst doen doet donker dokter droom dromen droog droge
fiets film fluit fijn feest fijne feit
geluid goed goede goud groen groene groot grote grond gras groei groeien
huis huizen hoed hoek hond honden hoofd hoog hoger hoe hout hut hotel
jou jouw jong jongen juf juist jurk
koe koek koken kom komen koning koud kroon kust kuiken kort konijn
lucht luid lui
maken man meer meisje melk mens met mij mijn mist moe moeder moeten mond mooi morgen minder midden
neus nog noot nooit
oma om ons ooit oog oor oud ouder onder ogen oren
rond rood rug ruim rust rok ronde
toren touw trots
vader van veel veer veld ver verder verf vergeet verjaar vers vier vijf vijver vind vinden vinger vis vlieg vliegen vliegt vlinder vlag voet vogel vol voor vork vorm vuur
warm wat water weg weer week weet wel welke wereld werk werken weten wie wiel wij wijs wild wil willen wind winter wit worden wordt winkel
bed beer been beest begin beker bel ben berg beter beurt bij bijna blij blijf blijven bloem boer boek boeken boom bomen boot boter boven buik buiten buurt
pen pet pijl plek plein peer prijs prins
zien zee zeker zelf zeven zijn zin zing zingen zomer zon zoet ziek zilver zit zitten gezin gezien
cijfer citroen
open spel spelen stop snoep soep help helpen kip spin groep knop poes spring springen kopje
sneeuw snel samen best test eens iets steeds soms sok schip schoen schrijf stoel stoep straat gisteren kamer arm kast lach acht nacht wacht kracht gezicht bocht blauw over avond even leven geven
baby jury typen yeti hobby
extra taxi mixen mixer exit pixel
quokka quiche
`.trim().split(/\s+/);

/** Whole sentences, for who knows both Shifts, the comma and the full stop: 20 to 30 letters. */
export const SENTENCES = [
  'Kijk, de hond rent met ons mee.', 'Vos bouwt een hut in het bos.', 'Eend drinkt thee, en Mol eet koek.',
  'Het regent, dus wij blijven binnen.', 'Gisteren vond ik een gouden ring.', 'Uil leest het liefst in het donker.',
  'Rij rustig, het ei is nog heel.', 'Morgen bakken we een grote koek.', 'Egel vond een ring onder de boom.',
  'In de tuin groeit een hoge bloem.', 'Doe je ogen dicht, en tel tot tien.', 'Kikker danst, en iedereen kijkt om.',
  'Niet doen, de soep is nog heet.', 'Wie het eerst komt, krijgt een ijsje.', 'Kom binnen, het is hier lekker warm.',
  'Reiger leest, en Gans luistert mee.', 'Sneeuw is koud, en thee is heet.', 'Tien kuikens rennen door het gras.',
  'Bij de vijver hoor ik een kikker.', 'Het licht ging uit, en toen riep Uil.', 'Gans vliegt hoog, en Mol graaft diep.',
  'Volg de weg, en kijk dan goed rond.', 'Ik eet het liefst een koek met jam.', 'Drie eenden drijven in de vijver.',
  'Neem een trui mee, want het is koud.', 'Wij tellen de sterren, en jij ook.', 'Jij tekent een huis, en ik een boom.',
  'Dit cadeau is voor Egel, denk ik.', 'Ons feest begint, de deur is open.', 'Vergeet je jas niet, het is guur.',
];
