/** Everything the new games of world 4 put on screen. Only letters taught up to the room of each game. */

export type Point = [x: number, y: number];
/** `words` is only there for the story. */
export interface Picture { name: string; words?: string[]; path: Point[]; eyes?: Point[] }

/**
 * Star pictures on a field of 600 x 330. `path` holds the corners, drawn from the first to the last. With more letters
 * than corners, the longest lines get extra stars. `words` belong to the story; the last one is what it is.
 * `eyes` appear when the picture is finished, so that it comes alive.
 */
export const PICTURES: Picture[] = [
  { name: 'vis', words: ['diep', 'vin', 'vis'], path: [[50, 165], [160, 80], [300, 65], [420, 135], [545, 60], [505, 165], [545, 270], [420, 200], [300, 265], [160, 250], [50, 165]], eyes: [[130, 150]] },
  { name: 'peer', words: ['sap', 'rijp', 'peer'], path: [[335, 0], [300, 70], [372, 105], [388, 180], [445, 255], [400, 325], [300, 330], [200, 325], [155, 255], [212, 180], [228, 105], [300, 70]] },
  { name: 'vlieger', words: ['wind', 'op', 'vlieger'], path: [[500, 325], [425, 285], [365, 325], [300, 255], [150, 120], [300, 0], [450, 120], [300, 255]] },
  { name: 'vogel', words: ['veer', 'vleugel', 'vogel'], path: [[570, 135], [490, 80], [400, 115], [300, 0], [170, 10], [265, 125], [40, 90], [110, 200], [250, 265], [410, 245], [500, 185], [570, 135]], eyes: [[488, 122]] },
];
/** Extra pictures in the Speelhal, where the words come from the list. */
export const MORE_PICTURES: Picture[] = [
  { name: 'huis', path: [[150, 325], [150, 150], [300, 10], [450, 150], [450, 325], [150, 325]] },
  { name: 'boot', path: [[300, 220], [300, 0], [450, 170], [300, 220], [530, 230], [450, 325], [150, 325], [70, 230], [300, 220]] },
  { name: 'hart', path: [[300, 325], [130, 180], [120, 70], [200, 10], [300, 85], [400, 10], [480, 70], [470, 180], [300, 325]] },
  { name: 'ster', path: [[300, 0], [345, 115], [470, 120], [372, 195], [410, 315], [300, 245], [190, 315], [228, 195], [130, 120], [255, 115], [300, 0]] },
  { name: 'poes', path: [[170, 325], [130, 190], [140, 10], [230, 80], [370, 80], [460, 10], [470, 190], [430, 325], [170, 325]], eyes: [[235, 180], [365, 180]] },
];

/** Who can be under the wool; `as` is the hero shape and colour, without it `animalMarkup` or MOL draws it. */
export const WOOLLY: Record<string, { as?: [shape: string, color: string] }> = {
  beer: { as: ['beer', 'cacao'] }, octopus: { as: ['octopus', 'druif'] }, panda: { as: ['panda', 'munt'] }, vos: { as: ['vos', 'sinaas'] },
  uil: { as: ['uil', 'bosbes'] }, kat: { as: ['kat', 'citroen'] }, konijn: { as: ['konijn', 'framboos'] }, hond: { as: ['hond', 'cacao'] },
  kikker: { as: ['kikker', 'appel'] }, egel: {}, slak: {}, slang: {}, eend: {}, gans: {}, mol: {},
};
/** Too much alike to choose between while half of it is still covered. */
export const ALIKE = [['eend', 'gans'], ['kat', 'vos'], ['hond', 'beer'], ['beer', 'mol'], ['mol', 'panda'], ['uil', 'mol']];

/** What can be stacked. Every picture exists since 2018 or longer, so Windows 10 has it. */
export const STACK: Record<string, string> = {
  zeep: '🧼', zwaan: '🦢', zon: '☀️', zoen: '💋', puzzel: '🧩', bezem: '🧹', zout: '🧂', zeilboot: '⛵',
  vis: '🐟', viool: '🎻', bed: '🛏️', boek: '📕', koffer: '🧳', trommel: '🥁', cadeau: '🎁', beker: '🏆', cactus: '🌵', piano: '🎹', clown: '🤡', pompoen: '🎃',
  taart: '🍰', olifant: '🐘', klok: '⏰', ballon: '🎈', hoed: '🎩', pakket: '📦',
};
