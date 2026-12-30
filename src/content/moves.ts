export interface Move { id: string; text: string; seconds: number; caution?: string }

/** A break is one big move, one stretch and one to loosen up, so it ends calmly. */
export const MOVES: Move[][] = [
  [
    { id: 'spin', text: 'Sta op en draai langzaam rond. Eerst links, dan rechts!', seconds: 10, caution: 'Duizelig? Dan stop je.' },
    { id: 'march', text: 'Stamp op de plaats, als een snoeprobot!', seconds: 15 },
    { id: 'hop', text: 'Spring zachtjes, als popcorn in de pan!', seconds: 10, caution: 'Niet op gladde sokken.' },
    { id: 'stir', text: 'Roer met je hele armen in een reuzenpan!', seconds: 10 },
  ],
  [
    { id: 'reach', text: 'Reik naar de lucht en pluk de hoogste snoepjes!', seconds: 10 },
    { id: 'wide', text: 'Doe je armen wijd open, als een snoeppapiertje!', seconds: 10 },
    { id: 'shrug', text: 'Schouders naar je oren... en laat ze vallen!', seconds: 10 },
  ],
  [
    { id: 'shake', text: 'Schud je handen los, als natte pootjes!', seconds: 10 },
    { id: 'stars', text: 'Maak sterren van je handen. En weer los.', seconds: 10 },
    { id: 'gaze', text: 'Kijk naar iets heel ver weg. Adem rustig in en uit.', seconds: 20 },
  ],
];
