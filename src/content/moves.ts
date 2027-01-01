export interface Move { id: string; text: string; seconds: number; caution?: string }

/** A big break is one big move, one stretch and one to loosen up, so it ends calmly. Each id has an animation in style.css. */
export const MOVES: Move[][] = [
  [
    { id: 'spin', text: 'Sta op en draai langzaam rond. Eerst links, dan rechts!', seconds: 10, caution: 'Duizelig? Dan stop je.' },
    { id: 'march', text: 'Stamp op de plaats, als een snoeprobot!', seconds: 15 },
    { id: 'hop', text: 'Spring zachtjes, als popcorn in de pan!', seconds: 10, caution: 'Niet op gladde sokken.' },
    { id: 'stir', text: 'Maak grote rondjes met je armen. Roer in de reuzenpan!', seconds: 10 },
    { id: 'skate', text: 'Schaats op de plaats: stap van links naar rechts!', seconds: 15, caution: 'Niet glijden op je sokken.' },
    { id: 'climb', text: 'Klim op een onzichtbare ladder!', seconds: 15 },
    { id: 'tiptoe', text: 'Ga op je tenen staan. En zak langzaam terug.', seconds: 12, caution: 'Wiebel je? Houd de tafel vast.' },
    { id: 'swim', text: 'Sta op en zwem op je rug door de limonade!', seconds: 12, caution: 'Heb je genoeg ruimte?' },
    { id: 'frog', text: 'Zak een beetje door je knieën, als een kikker. En weer omhoog!', seconds: 12 },
  ],
  [
    { id: 'reach', text: 'Reik omhoog en pluk de hoogste snoepjes!', seconds: 10 },
    { id: 'wide', text: 'Doe je armen wijd open, als een snoeppapiertje!', seconds: 10 },
    { id: 'shrug', text: 'Schouders naar je oren... en laat ze vallen!', seconds: 10 },
    { id: 'twist', text: 'Voeten stil. Draai je bovenlijf rustig naar links en naar rechts.', seconds: 12 },
    { id: 'sidebend', text: 'Buig langzaam opzij, als riet in de wind. Links en rechts.', seconds: 12 },
    { id: 'hug', text: 'Geef jezelf een knuffel. En dan je armen wijd open!', seconds: 12 },
  ],
  [
    { id: 'shake', text: 'Schud je handen los, als natte pootjes!', seconds: 10 },
    { id: 'gaze', text: 'Kijk naar iets heel ver weg. Adem rustig in en uit.', seconds: 20 },
    { id: 'melt', text: 'Laat je schouders en armen smelten, als chocola.', seconds: 12 },
    { id: 'breathe', text: 'Adem rustig in. Blaas langzaam een kaarsje uit.', seconds: 20 },
  ],
];
