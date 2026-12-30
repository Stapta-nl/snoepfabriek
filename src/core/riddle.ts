/** right: right letter and place; moved: right letter, wrong place; wrong: not in the word (any more). */
export type Mark = 'right' | 'moved' | 'wrong';

export function markGuess(guess: string, password: string): Mark[] {
  const left = [...password];
  const marks: Mark[] = [...guess].map((c, i) => {
    if (c !== password[i]) return 'wrong';
    left.splice(left.indexOf(c), 1);
    return 'right';
  });
  [...guess].forEach((c, i) => {
    const at = left.indexOf(c);
    if (marks[i] === 'right' || at < 0) return;
    left.splice(at, 1);
    marks[i] = 'moved';
  });
  return marks;
}
