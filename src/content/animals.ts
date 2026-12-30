export type Animal = 'egel' | 'slak' | 'slang' | 'hagedis' | 'kikker' | 'eend' | 'gans' | 'reiger';
type Trait = 'veren' | 'poten' | 'lang' | 'groen' | 'wit';

/** What a clue can be about; `yes` and `no` are the clue, `have` and `lack` what an animal answers. */
export const TRAITS: Record<Trait, { yes: string; no: string; have: string; lack: string; animals: Animal[] }> = {
  veren: { yes: 'Het heeft veren.', no: 'Het heeft geen veren.', have: 'Ik heb wél veren!', lack: 'Ik heb geen veren!', animals: ['eend', 'gans', 'reiger'] },
  poten: { yes: 'Het heeft poten.', no: 'Het heeft geen poten.', have: 'Ik heb wél poten!', lack: 'Ik heb geen poten!', animals: ['egel', 'hagedis', 'kikker', 'eend', 'gans', 'reiger'] },
  lang: { yes: 'Het heeft heel lange poten.', no: 'Het heeft geen lange poten.', have: 'Ik heb wél lange poten!', lack: 'Ik heb geen lange poten!', animals: ['reiger'] },
  groen: { yes: 'Het is groen.', no: 'Het is niet groen.', have: 'Ik ben wél groen!', lack: 'Ik ben niet groen!', animals: ['slang', 'hagedis', 'kikker'] },
  wit: { yes: 'Het is wit.', no: 'Het is niet wit.', have: 'Ik ben wél wit!', lack: 'Ik ben niet wit!', animals: ['gans'] },
};
export type { Trait };
export const ANIMALS: Animal[] = ['egel', 'slak', 'slang', 'hagedis', 'kikker', 'eend', 'gans', 'reiger'];

export interface Question { trait: Trait; yes: boolean }

const fits = (a: Animal, q: Question) => TRAITS[q.trait].animals.includes(a) === q.yes;
export const misfits = (animals: Animal[], q: Question) => animals.filter((a) => !fits(a, q));

/** Clues that leave only `thief`, as far as the traits can tell them apart. */
export function questionsFor(thief: Animal, first: Trait[] = [], rng: () => number = Math.random): Question[] {
  let left = ANIMALS;
  const questions: Question[] = [];
  const order = [...first, ...(Object.keys(TRAITS) as Trait[]).filter((x) => !first.includes(x)).sort(() => rng() - 0.5)];
  for (const trait of order) {
    const q = { trait, yes: TRAITS[trait].animals.includes(thief) };
    const out = misfits(left, q);
    if (!out.length) continue;
    questions.push(q);
    left = left.filter((a) => !out.includes(a));
  }
  return questions;
}
/** Animals that the traits identify without doubt, so each can be the answer. */
export const THIEVES: Animal[] = ANIMALS.filter((a) => {
  let left = ANIMALS;
  for (const q of questionsFor(a)) left = left.filter((x) => fits(x, q));
  return left.length === 1;
});
