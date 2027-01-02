# Building the next world

Everything a new session needs to go on. **Spoilers.** Read [design.md](design.md) first for principles, story
and the teaching plan. Keep this page up to date: after a world is built, replace what is no longer true.

## Where we are

All six worlds are built and the story is complete. Since version 0.11.0 there is also *De Bezorgronde*, short practice for every day
(see design.md). What comes next depends on how children like both, so ask for that first. New rooms could be something extra after the end, such as numbers (see below), or free play with wishes of friends.

### Next: numbers, special characters and a certificate

The owner wants both. The certificate is an extra, never the goal: children learn by wanting to play again. The benchmark below is a
**proposal**, not yet approved or reviewed by the advisers.

| Part | Proposed benchmark |
| --- | --- |
| Letters, capitals, comma and full stop | 100 key presses a minute and 95% right first time, in unseen sentences |
| Numbers and special characters | 90% right first time, each one seen often enough. No speed |
| Fingers and eyes | A parent watches once and confirms: ten fingers, eyes on the screen. The game cannot see this |

- **Where 100 comes from:** Typetuin asks 100 correct key presses a minute for 8 minutes, or 75 with adapted norms. GigaKids (2015) asked 100 with
  at most 2% mistakes, 3% with dyslexia. Both let children correct mistakes first, so their percentages cannot be compared with ours.
- **Numbers go beyond those courses:** the Typetuin exam has none, and children may look at the keyboard for them.
- **75 a minute** is a choice for every child, without asking why. The certificate says what was typed, without "passed" or "failed".
- **No exam day:** the best of several normal rounds counts, trying again is always possible, and speed still never touches stars.
- Numbers are long reaches for small hands, so few at a time and never in fast games. `movement-specialist` reviews this first.
- When it is built, change the answer about the diploma on the page for parents (`public/gratis-typecursus`).

### Learned from playtests

After world 1 (version 0.3.0):

- They enjoyed the story, but a rival typing site was more fun: more mini games, and free choice between them.
- Time limits were disliked. That is why "Op jouw beurt" exists.
- Animals were wanted as heroes, next to sweets.
- The first boss was too static, the first story too long to read, and the word *kajak* too rare for a riddle.
- It was unclear that the rest had not been built yet.

After worlds 2 and 3:

- Falling sweets, the theatre, the code door and the dragon were liked best. A code door with the same word every time was not;
  that is why replays have a riddle of their own.
- Choosing between tins in the bonbon bar was hardest, and *honing* took five guesses.

Worlds 4, 5 and 6 have **not** been played by children yet. Ask about them, and for a play data download:

- Which mini game do they want to play again most?
- On the rainbow path, do they count steps and pick a word for where it lands, or just take the suggestion?
- In the wool, do they dare to guess early? Do they find the golden letters by themselves?
- In the tower, is a crooked layer funny or annoying? Are B and V mixed up? Do P and Z tire the little fingers?
- In the maze, do they follow the drops or look for lollies? Do they ever feel lost?
- With the sleeping cat, do they see the comma and the full stop in time? Is waiting nice or boring?
- Is it clear that the Grey Blob is sad, and that the flavours help?
- Do they use the Shift of the other hand, or always the same one? Do they let go of it? Do their little fingers get tired?
- Do they make up a taste of their own or take the ideas? Do they come back to make another one?
- Did they expect that Florus was the thief, and were they happy with the end?

The Bezorgronde has not been played by children yet either. Ask, after a week or two:

- Do they come back to it by themselves, and do they stop after one round? Does five minutes feel short or long?
- Which customer do they remember? Do they look at the village, and do they want to know the answer to last evening's question?
- Is racing against *gewone ik* fun or stressful? Which one do they choose? Do they notice that the calm one is suggested?
- Do they read ahead, or type letter by letter? Is the space bar forgotten, and with which thumb do they press it?
- Do they get tired hands? Do they really let go of the keys during the rests?
- Does the kart grow often enough?

### Where the story stands

It has ended. Dora said sorry, Florus gave the recipe back and tasted the flavour that the player made up, and he works in the factory
again. The Slurper, his machine, is unplugged. Everybody is a friend now.

### Facts about Shift

- Games get small letters. Words keep their capital, `TypedWord` compares small letters, and `api.shift(wanted)` must be asked before
  a letter counts. `Choices` does that by itself; `trein.ts` and `hap.ts` handle their own words and ask it themselves.
- `ShiftJudge` in `core/shift.ts` decides. Rooms with capitals have `capitals: true`; elsewhere Shift and Caps Lock do nothing.
- The keys are called `‹` (left) and `›` (right) in `newKeys`, `World.keys`, `attempts` and `mastered`. They are not in `keys`, which is about letters.
- `data-expect` holds the capital itself. In practice, `data-key` on the big key says what to press, for scripts.

## Steps

1. Ask for feedback and play data; `telemetry-analyst` reads the file.
2. `game-designer` drafts rooms. Then `learning-specialist`, `movement-specialist` and `motivation-coach` review
   the draft side by side. Add the result to design.md.
3. Build (below). `dutch-editor` checks the text, `playtester` plays it.
4. `npm test`, `npm run e2e`, and `npm run look -- <room>` for every new room. Look at the pictures.
   Also play it on a phone, or at 390 x 844 and 844 x 390 with touch: is every word readable, and can everything be done by tapping?
5. Raise the version, open a pull request. Merging publishes, so the owner decides when.

What worked for worlds 2 to 6: 7 rooms, two new letters at a time followed by a room without new letters, a different
verb for every room, most games impossible to lose, 50 to 70 letters or 1.5 to 2.5 minutes per game for a beginner,
a riddle just before the boss, and a boss that uses everything.

## Where things go

| What | Where |
| --- | --- |
| Rooms, scenes, word lists, clues | new `src/content/world7.ts`, same shape as `world6.ts`; words that only one game uses in a file like `tower.ts` |
| Add the world | `WORLDS`, `CLUES` and `ARCADE` in `src/content/worlds.ts` |
| New kind of game | `GameKind` in `stage.ts`, a file in `src/games`, `GAMES` in `src/games/index.ts`, `t.games` in `nl.ts`, `ICONS` in `screens/arcade.ts` |
| Game without a room in the story | also `ARCADE_ONLY` in `worlds.ts`, with its goal in `nl.ts`; `tweeling.ts` is an example |
| Game with a clock | also `CLOCKED` in `screens/arcade.ts` and `PACED` in `screens/play.ts`; it must work with `api.timed` false |
| Game in the demo | `DEMOS` in `src/content/demo.ts`, captions in `t.demo` in `nl.ts`; see below |
| New boss | `boss` in the room; drawing in `ui/character.ts`; `who`, `Attack` in `stage.ts`; `games/boss.ts` |
| New actor or set | `story.ts`, `ui/character.ts` or `ui/backdrops.ts`, sizes in `ui/scene.ts`, voice in `core/audio.ts`, name in `nl.ts` |
| Somebody in the village | `CUSTOMERS` in `content/village.ts`, drawings in `ui/village.ts`; a test checks the texts. No spoilers after world 2 |
| Words for the Bezorgronde | `COMMON` and `SENTENCES` in `content/village.ts`; tests say which are too heavy for weak fingers |
| Game for the first order | `PACKING` in `core/daily.ts`; it must use `api.nextWord` and no names, and `freePlay(stage)` must be true where the story has fixed words |
| Prizes | `core/achievements.ts`; `hat`, `shape` or `extra` names the part a prize opens |
| Parts of the hero (characters, hats, accessories) | name in `CHARACTER_OPTIONS` in `content/character.ts`, drawing in `ui/character.ts`. Free unless it is in `PART_LEVELS` or belongs to a prize. The "Nieuw" mark comes by itself; never add to `FIRST_OPTIONS`. Snouts go in `LOW_MOUTH`, narrow or odd bodies in `NECK`. Look at it with every hat and accessory, and in the movement break |

`Choices` and `differentWords` in `src/games/choices.ts` handle several words on screen. `koor.ts`, `brouw.ts`,
`lantaarn.ts`, `trein.ts`, `bonbon.ts`, `theater.ts`, `pluis.ts`, `bord.ts`, `doolhof.ts` and `sluip.ts` are good examples of games without a clock. `changeMind` lets a
child switch after one letter; set `secret` when choosing is a guess, so that only first letters light up and a wrong one is no mistake. `api.offer` lights up several keys to
choose from.

### Adding a game to the demo

Add it to `DEMOS` with a pace, 12 to 20 seconds, a hero and two or three captions of at most 70 characters; also add it to
`GAMES` in `tests/e2e/attract.spec.ts`. About five games is enough: replace one rather than making the loop longer.

- It gets the letters and words of world 1 (`arcadeStage`), because beginners take over. A game with its own words (`trein`,
  `brouw`, `bonbon`, `theater`) needs more letters, so it does not fit. Riddles do not either: the simulated player does not think.
- The simulated player types what the game asks for with `api.expect`, and presses the space bar when `.ready.show` is there.
- `at` in a caption is a time, or a selector for something that must be on screen first.
- `Round` in `src/screens/round.ts` runs both the demo and the real rooms. Whatever saves something belongs in `play.ts`.

### Still tied to world 6

These need a change as soon as there are more rooms:

- `play.ts` and `nl.ts` (`end`, `endText`): the last room of the last world shows the end of the story.
- `worlds.ts`: give the world a `map` picture.
- `tests/e2e/game.spec.ts` and `touch.spec.ts`: add the rooms to `ROOMS`, the world to `WORLD_NAMES` and riddles to `RIDDLES`; count the locked cabinets.
- `docs/design.md` and this page.

### Games on a phone

`Round` calls `fit(aspect)` on a game when its field is narrow, and `fit()` when there is room again; this can happen halfway a game.
Show less of the picture with `zoom` or `cover` from `src/games/fx.ts` and move words closer together. Keep the desktop arrangement as
it is. `tests/e2e/touch.spec.ts` checks every game in the Speelhal: words inside the field and at least 16 pixels high.
Texts say *Tik op* instead of *Druk op* on touch screens; `touch.goal` does that for goals of rooms.

### Traps we fell into

- In `style.css`, `vh` and `vw` are wrong in a page that is drawn larger or smaller. Use `var(--vh)` and `var(--vw)`, except in the layouts for phones.
- `localStorage` of a `file://` page can be empty after a quick reload in a test. `daily.spec.ts` plays from a made-up web address instead.
- A button with an endless animation can never be pressed by Playwright, and it is restless too.
- Games call `api.expect` while they are being created.
- A CSS animation replaces the `transform` attribute of the same element. Animate an inner group without one.
- When words on screen start with the same letter, the first in the list is taken. Use different first letters that
  are not neighbours on the keyboard, or match on everything typed so far, as `wie.ts` does.
- A set behind a game must go on far below its floor: on an upright phone much more of it is in view.
- Lists that are combined in a room must not share words; a test checks this.
- Averaging many colours gives grey-brown, and in this story grey means something is wrong.
- Simulated players are too quick when the clock is sped up a lot, because frames are capped at 0.1 second.
  Compare the letters typed with the reported seconds.
- Emojis from after 2019 (🪱, 🪵, 🫙) are missing on Windows 10. Never let a game depend on one.
- The map gives each room the class of its game, so a general class such as `.door` also hits the map.
- In CI, installing Playwright's browser hung. The checks use the Chrome that GitHub provides.

## Ideas not used yet

- Let characters drink a lemonade the child brewed, and react to what is in it.
- Let children pick favourite lemonades. The book keeps the newest 60.
