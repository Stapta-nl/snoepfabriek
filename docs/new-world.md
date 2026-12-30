# Building the next world

Everything a new session needs to go on. **Spoilers.** Read [design.md](design.md) first for principles, story
and the teaching plan. Keep this page up to date: after a world is built, replace what is no longer true.

## Where we are

Worlds 1 and 2 are live (version 0.4.0). World 3, **De Chocoladevulkaan**, is next: letters t u o w m.
Only its line in the table of design.md is decided; rooms, games and clues still need a design.

### Learned from playtests

After world 1 (version 0.3.0):

- They enjoyed the story, but a rival typing site was more fun: more mini games, and free choice between them.
- Time limits were disliked. That is why "Op jouw beurt" exists.
- Animals were wanted as heroes, next to sweets.
- The first boss was too static, the first story too long to read, and the word *kajak* too rare for a riddle.
- It was unclear that the rest had not been built yet.

World 2 has **not** been played by children yet. Ask about it, and for a play data download, before designing world 3:

- Which mini game do they pick again by themselves?
- In "Wie is de dief?", is it clear that you type the animals that do *not* fit?
- Which way do they play, with or without a clock, and why?
- Are the bosses exciting? Speeds, streaks and break times are estimates, only tested with a simulated beginner.

### Where the story stands

- Drop confessed that he fell asleep and lost his keys. The heron returned them, Drop now helps, and the sluice is open.
- Two of the six recipe pieces are found, one per boss.
- The children know that the thief is called "F" and can't taste: a spoon with an F (`lepel`), a note "Proeft naar
  niets. Alweer niets. - F." (`briefje`), and a piece of apron with warm chocolate and an F (`schort`).
- `schort` ends with "Dora weet vast meer!". World 3 has to pick that up: Dora once sent a taster away.
- Don't reveal the name Florus Grijs yet. World 4 has his diary.

### Facts about the new letters

- T is left index and U right index; W is left ring and O right ring; M is right index. T with U and W with O are
  mirrored pairs, like the pairs in world 2.
- With O and U nearly every common Dutch word can be typed, so whole sentences come within reach.
- The space bar has only been used in the brewery (spells) and as a super move.

## Steps

1. Ask for feedback and play data; `telemetry-analyst` reads the file.
2. `game-designer` drafts rooms. Then `learning-specialist`, `movement-specialist` and `motivation-coach` review
   the draft side by side. Add the result to design.md.
3. Build (below). `dutch-editor` checks the text, `playtester` plays it.
4. `npm test`, `npm run e2e`, and `npm run look -- <room>` for every new room. Look at the pictures.
5. Raise the version, open a pull request. Merging publishes, so the owner decides when.

What worked for world 2: 7 rooms, two new letters at a time followed by a room without new letters, a different
verb for every room, most games impossible to lose, 50 to 70 letters or 1.5 to 2.5 minutes per game for a beginner,
a riddle just before the boss, and a boss that uses everything.

## Where things go

| What | Where |
| --- | --- |
| Rooms, scenes, word lists, clues | new `src/content/world3.ts`, same shape as `world2.ts` |
| Add the world | `WORLDS`, `CLUES` and `ARCADE` in `src/content/worlds.ts` |
| New kind of game | `GameKind` in `stage.ts`, a file in `src/games`, `GAMES` in `src/games/index.ts`, `t.games` in `nl.ts`, `ICONS` in `screens/arcade.ts` |
| Game with a clock | also `CLOCKED` in `screens/arcade.ts` and `PACED` in `screens/play.ts`; it must work with `api.timed` false |
| New boss | `boss` in the room; drawing in `ui/character.ts`; `who`, `Attack` in `stage.ts`; `games/boss.ts` |
| New actor or set | `story.ts`, `ui/character.ts` or `ui/backdrops.ts`, sizes in `ui/scene.ts`, voice in `core/audio.ts`, name in `nl.ts` |
| Prizes and hats | `core/achievements.ts`, `content/character.ts`, `ui/character.ts` |

`Choices` and `differentWords` in `src/games/choices.ts` handle several words on screen. `koor.ts`, `brouw.ts` and
`lantaarn.ts` are good examples of games without a clock.

### Still tied to world 2

These need a change as soon as world 3 has rooms:

- `screens/map.ts`: worlds after the first all show the swamp (`backdropMarkup('moeras')`), and the "still being built"
  note only shows when `furthest === 1`.
- `nl.ts`: `theEnd` says that the volcano is still being built.
- `worlds.ts`: `arcadeStage` recognises real words by the vowels a, e and i. Add o and u.
- `tests/e2e/game.spec.ts`: add the rooms to `ROOMS`; the node index assumes two worlds (`i < 6 ? i : i - 6`), and
  riddle rooms need their own test.
- `docs/design.md` and this page.

### Traps we fell into

- Games call `api.expect` while they are being created.
- A CSS animation replaces the `transform` attribute of the same element. Animate an inner group without one.
- When words on screen start with the same letter, the first in the list is taken. Use different first letters that
  are not neighbours on the keyboard, or match on everything typed so far, as `wie.ts` does.
- Lists that are combined in a room must not share words; a test checks this.
- Averaging many colours gives grey-brown, and in this story grey means something is wrong.
- Simulated players are too quick when the clock is sped up a lot, because frames are capped at 0.1 second.
  Compare the letters typed with the reported seconds.
- In CI, installing Playwright's browser hung. The checks use the Chrome that GitHub provides.

## Ideas not used yet

- Let characters drink a lemonade the child brewed, and react to what is in it.
- The space bar during a boss fight; short sentences.
- Bring back letters that were not practised for a few days.
- Let children pick favourite lemonades. The book keeps the newest 60.
