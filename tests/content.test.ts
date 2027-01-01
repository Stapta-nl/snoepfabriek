import { DEMOS } from '../src/content/demo';
import { expect, test, vi } from 'vitest';
import { ANIMALS, misfits, questionsFor, THIEVES } from '../src/content/animals';
import { FIRST_NAMES, INGREDIENTS, LAST_NAMES, SPELLS } from '../src/content/brew';
import { CHARACTER_OPTIONS } from '../src/content/character';
import { MAX_LINE } from '../src/content/story';
import { ARCADE, arcadeStage, CLUES, knownKeys, STAGES, WORLDS } from '../src/content/worlds';
import { MORE_PICTURES, PICTURES, STACK, WOOLLY } from '../src/content/clouds';
import { RIDDLES } from '../src/content/riddles';
import { JARS, MAZE, POTION, STEPS, SWEET } from '../src/content/labyrinth';
import { DOES, FILLINGS, HORN, MORE_FILLINGS, RIBBONS, WHERE, WHO } from '../src/content/volcano';
import { ACTIONS, BUBBLE_NAMES, CALLS, CAST, FRIENDS, IDEAS, LEFT_NAMES, PLACES, RECIPE, RIGHT_NAMES, SCRIPT } from '../src/content/tower';
import { t } from '../src/content/nl';
import { ACHIEVEMENTS } from '../src/core/achievements';
import { fingerFor, isCapital, LEFT, RIGHT, ROWS, shiftFor, TypedWord, wordPicker } from '../src/core/typing';
import { changeMind, freshWord, near } from '../src/games/choices';
import { starsOn } from '../src/games/sterren';
import type { GameApi } from '../src/games/types';
import { mix } from '../src/ui/bottle';
import { heroMarkup } from '../src/ui/character';

const onlyKnown = (words: string[], room: string) => {
  for (const ch of words.join('').toLowerCase()) expect(knownKeys(room) + ' ', room).toContain(ch);
};

test('every room only uses letters that were already taught', () => {
  for (const stage of STAGES) onlyKnown([...stage.words, ...(stage.boss?.burst ?? []), ...(stage.boss?.shields ?? []), ...(stage.sentences ?? []), stage.password ?? ''], stage.id);
  onlyKnown([...Object.keys(INGREDIENTS), ...SPELLS, ...FIRST_NAMES, ...LAST_NAMES], 'w2-brouw');
  onlyKnown(ANIMALS, 'w2-reiger');
  onlyKnown(PICTURES.flatMap((x) => x.words!), 'w4-sterren');
  onlyKnown(Object.keys(WOOLLY), 'w4-pluis');
  onlyKnown(Object.keys(STACK), 'w4-toren');
  const brewed = [...Object.keys(POTION.ingredients), ...POTION.spells, ...POTION.first, ...POTION.last];
  onlyKnown(brewed, 'w5-brouw');
  onlyKnown(JARS.map((x) => x.label), 'w5-potjes');
  onlyKnown([HORN], 'w3-trein');
  onlyKnown([...Object.keys(FILLINGS), ...MORE_FILLINGS, ...RIBBONS], 'w3-bonbon');
  onlyKnown([...Object.keys(WHO), ...Object.keys(DOES), ...Object.keys(WHERE)], 'w3-theater');
});

test('every world teaches exactly the letters it promises', () => {
  for (const w of WORLDS) if (w.stages.length) expect(w.stages.map((x) => x.newKeys).join('').split('').sort()).toEqual([...w.keys].sort());
});

/** The row of a key, to find one finger that jumps over the home row. */
const rowOf = (ch: string) => ROWS.findIndex((r) => r.includes(ch));
const jumps = (raw: string, text = raw.toLowerCase()) => [...text.replaceAll(' ', '')].flatMap((c, i, all) => (i && c !== all[i - 1] && fingerFor(c) === fingerFor(all[i - 1]!) && Math.abs(rowOf(c) - rowOf(all[i - 1]!)) === 2 ? [all[i - 1]! + c] : []));

/** Everything that is typed in the tower, apart from the words of the rooms. */
const sentences = Object.keys(CAST).flatMap((who) => Object.keys(ACTIONS).flatMap((a) => [`${who} ${a}.`, ...Object.keys(PLACES).map((where) => `${who} ${a} ${where}.`), ...Object.keys(ACTIONS).filter((b) => b !== a).map((b) => `${who} ${a}, ${b} en ${b}.`)]));
const tower = [...LEFT_NAMES, ...BUBBLE_NAMES, ...RIGHT_NAMES, ...FRIENDS.map((x) => x.name), ...sentences, ...RECIPE, ...IDEAS.flatMap((x, i) => Object.keys(x).map((y) => `${RECIPE[i]}${y}.`))];

test('a capital only asks for a Shift that was taught, and never for two little fingers next to each other', () => {
  const taught = (names: string[], room: string) => { for (const n of names) for (const c of n) if (isCapital(c)) expect(knownKeys(room), `${room}: ${n}`).toContain(shiftFor(c)); };
  onlyKnown(tower, 'w6-trein');
  taught([...LEFT_NAMES, 'Hoi'], 'w6-trein');
  taught(BUBBLE_NAMES, 'w6-bellen');
  expect([...LEFT_NAMES, ...BUBBLE_NAMES, 'Hoi'].every((n) => shiftFor(n[0]!) === LEFT)).toBe(true);
  expect([...RIGHT_NAMES].every((n) => shiftFor(n[0]!) === RIGHT)).toBe(true);
  for (const n of [...LEFT_NAMES, ...BUBBLE_NAMES, ...RIGHT_NAMES]) expect(n).toMatch(/^[A-OR-Y][a-z]+$/);
  for (const n of [...LEFT_NAMES, ...BUBBLE_NAMES]) expect(n).not.toMatch(/^A/);
  expect(SCRIPT.map((x) => x.at(-1)!.after)).toEqual(['.', '.', '.']);
});

test('the names in the game are not those of the makers', () => {
  const makers = t.credits.match(/[A-Z][a-z]+/g)!;
  expect([...LEFT_NAMES, ...BUBBLE_NAMES, ...RIGHT_NAMES].filter((n) => makers.includes(n))).toEqual([]);
});

test('the stage always has somebody for both Shift keys, and the Slurper too', () => {
  for (const names of [Object.keys(CAST), Object.keys(CALLS)]) for (const side of [LEFT, RIGHT]) expect(names.filter((n) => shiftFor(n[0]!) === side).length).toBeGreaterThanOrEqual(3);
  expect(Object.keys(CALLS).every((x) => /^[A-Z][a-z]+, [a-z ]+\.$/.test(x))).toBe(true);
});

test('there are always three ideas for a recipe that start with different letters', () => {
  for (const list of IDEAS) for (const first of Object.keys(list)) {
    const chosen = [first];
    for (const x of Object.keys(list)) if (chosen.length < 3 && !chosen.some((o) => near(o[0]!, x[0]!))) chosen.push(x);
    expect(chosen, first).toHaveLength(3);
  }
});

test('from world 5 no finger jumps two rows, also not across a space', () => {
  const typed = WORLDS.slice(4).flatMap((w) => w.stages).flatMap((x) => [...x.words, ...(x.boss?.shields ?? []), ...(x.sentences ?? [])]).concat(tower);
  for (const text of [...typed, ...JARS.map((x) => x.label), ...Object.keys(POTION.ingredients), ...POTION.spells, ...POTION.first.flatMap((a) => POTION.last.map((b) => `${a} ${b}`))]) expect(jumps(text), text).toEqual([]);
});

test('the maze is one piece: every way leads to the next crossing, and no side corridor is in the way', () => {
  MAZE.forEach(({ at, way, sides }, i) => {
    const [dx, dy] = STEPS[way], next = MAZE[i + 1];
    if (next) expect([at[0] + dx, at[1] + dy], `crossing ${i}`).toEqual(next.at);
    const before = MAZE[i - 1]?.way, back = before ? STEPS[before].map((n) => -n || 0) : [-1, 0];
    const ways = [way, ...sides.map((x) => x.way)];
    expect(new Set(ways).size).toBe(ways.length);
    for (const w of ways) expect(STEPS[w].map((n) => n || 0), `crossing ${i}`).not.toEqual(back);
  });
  expect(MAZE.flatMap((c) => c.sides).filter((x) => x.find === SWEET)).toHaveLength(4);
});

test('the star pictures have room for a letter at every corner', () => {
  for (const x of PICTURES) expect(x.words!.join('').length, x.name).toBeGreaterThanOrEqual(x.path.length - 1);
  for (const x of [...PICTURES, ...MORE_PICTURES]) for (const n of [x.path.length - 1, 16]) {
    const points = starsOn(x.path, n);
    expect(points.length, x.name).toBe(Math.max(n, x.path.length - 1) + 1);
    for (let i = 1; i < points.length; i++) expect(Math.hypot(points[i]![0] - points[i - 1]![0], points[i]![1] - points[i - 1]![1]), x.name).toBeGreaterThan(38);
  }
});

test('after one letter you may change your mind, but a slip of the finger is a mistake', () => {
  const option = (text: string) => ({ word: new TypedWord(text), el: undefined as never, update() {} });
  const items = [option('koek'), option('wafel'), option('iets')];
  items[0]!.word.type('k');
  expect(changeMind(items, 'i')).toBeUndefined();
  expect(changeMind(items, 'w')).toBe(items[1]);
  expect(items[0]!.word.pos).toBe(0);
  items[0]!.word.type('k');
  items[0]!.word.type('o');
  expect(changeMind(items, 'w')).toBeUndefined();
});

test('references exist and ids are unique', () => {
  for (const stage of STAGES) for (const clue of [stage.clue, ...(stage.clues ?? [])]) if (clue) expect(CLUES).toHaveProperty(clue);
  for (const a of ACHIEVEMENTS) for (const part of ['hat', 'shape', 'extra'] as const) if (a[part]) expect(CHARACTER_OPTIONS[part]).toContain(a[part]);
  for (const a of ARCADE) expect(STAGES.map((x) => x.id)).toContain(a.room);
  expect(new Set(STAGES.map((x) => x.id)).size).toBe(STAGES.length);
  expect(new Set(ACHIEVEMENTS.map((x) => x.id)).size).toBe(ACHIEVEMENTS.length);
  for (const stage of STAGES) expect(new Set(stage.words).size, stage.id).toBe(stage.words.length);
});

test('the answer to a riddle is not given away in an earlier room', () => {
  for (const stage of STAGES) if (stage.password) {
    for (const x of STAGES.slice(0, STAGES.indexOf(stage))) expect(x.words, x.id).not.toContain(stage.password);
  }
  expect(Object.keys(FILLINGS)).not.toContain('honing');
});

test('the code door has a new word every time it is played again', async () => {
  const secret = STAGES.flatMap((x) => x.password ?? []);
  expect(new Set(RIDDLES.map(([word]) => word)).size).toBe(RIDDLES.length);
  for (const [word, riddle, hint] of RIDDLES) {
    expect(word).toMatch(/^[a-z]{3,6}$/);
    expect(secret).not.toContain(word);
    expect((riddle + hint).toLowerCase(), word).not.toContain(word);
  }
  for (const stage of STAGES.filter((x) => x.game === 'door')) {
    const letters = knownKeys(stage.id);
    // A new session for every door: the words that were used are remembered.
    vi.resetModules();
    const { withRiddle } = await import('../src/content/riddles');
    const words = Array.from({ length: 8 }, () => withRiddle(stage, letters).password!);
    onlyKnown(words, stage.id);
    expect(new Set(words).size, stage.id).toBe(8);
    for (let i = 0, last = ''; i < 100; i++) {
      const { password } = withRiddle(stage, letters);
      expect(password).not.toBe(last);
      last = password!;
    }
  }
});

test('free play knows words with only an O or U', () => {
  expect(arcadeStage('sprong', '', STAGES).words).toEqual(expect.arrayContaining(['mol', 'hut']));
});

test('every character option can be drawn', () => {
  const base = Object.fromEntries(Object.entries(CHARACTER_OPTIONS).map(([part, list]) => [part, list[0]!]));
  for (const [part, list] of Object.entries(CHARACTER_OPTIONS)) for (const option of list) {
    expect(heroMarkup({ ...base, [part]: option } as never), option).not.toContain('undefined');
  }
});

test('story lines are short', () => {
  for (const stage of STAGES) for (const beat of [...stage.intro, ...stage.outro]) {
    expect(beat.text?.length ?? 0, beat.text).toBeLessThanOrEqual(MAX_LINE);
  }
});

test('free play offers variety with known letters only', () => {
  for (const { game, room } of ARCADE) {
    const from = STAGES.findIndex((x) => x.id === room) + 1;
    for (const count of [from, STAGES.length]) {
      const { words } = arcadeStage(game, '', STAGES.slice(0, count));
      if (game !== 'door' && game !== 'brouw' && game !== 'wie' && game !== 'theater') expect(words.length, game).toBeGreaterThanOrEqual(4);
      onlyKnown(words, STAGES[count - 1]!.id);
      expect(words).not.toContain('kajak');
    }
  }
});

test('the twelve cards of the twins can always be told apart', () => {
  for (let count = STAGES.findIndex((x) => x.id === 'w1-baas') + 1; count <= STAGES.length; count++) {
    const { words } = arcadeStage('tweeling', '', STAGES.slice(0, count));
    for (let i = 0; i < 20; i++) {
      const api = { nextWord: wordPicker(words, {}) } as GameApi;
      const cards: string[] = [];
      while (cards.length < 12) {
        const word = freshWord(api, cards);
        expect(word, `${count} rooms, after ${cards}`).toBeTruthy();
        cards.push(word!);
      }
      for (const a of cards) expect(cards.filter((b) => b.startsWith(a)), a).toEqual([a]);
    }
  }
});

test('the questions about the animals always leave only the culprit', () => {
  expect(THIEVES).toContain('reiger');
  expect(THIEVES.length).toBeGreaterThanOrEqual(4);
  for (const thief of THIEVES) {
    let left = ANIMALS;
    for (const q of questionsFor(thief)) {
      const out = misfits(left, q);
      expect(out.length).toBeGreaterThan(0);
      left = left.filter((a) => !out.includes(a));
    }
    expect(left).toEqual([thief]);
  }
});

test('a lemonade always has a bright colour of its own', () => {
  expect(mix(Object.keys(INGREDIENTS))).toMatch(/^hsl\(\d+ 78% 62%\)$/);
  expect(mix(['gras', 'sla'])).not.toBe(mix(['kersen', 'gelei']));
});

test('demo captions are short, and its games can be played with the letters of world 1', () => {
  for (const d of DEMOS) {
    for (const cue of d.cues) expect(cue.text.length, cue.text).toBeLessThanOrEqual(70);
    const words = arcadeStage(d.game, '', [...WORLDS[0]!.stages]).words;
    expect(words.length).toBeGreaterThan(8);
    for (const w of words) expect(w).toMatch(/^[asdfjkl]+$/);
  }
});
