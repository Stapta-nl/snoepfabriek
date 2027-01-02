# De Snoepfabriek

Dutch touch-typing adventure for children aged 8–12 who are complete beginners. It should feel like a
game (Kirby, Splatoon, Mario Kart, Zelda), never like a typing course. Read `docs/design.md` before
changing gameplay, story or teaching order, and `docs/new-world.md` before building a world: it says where we
are, what is next and what to watch out for.

## Commands

- `npm run dev`: play locally
- `npm test`: unit and content tests (seconds)
- `npm run e2e`: builds, then a browser plays every room (two to three minutes; add `-- --workers=4` on a quick computer). Run it after changing games, screens or saving
- `npm run look -- <room>`: a simulated beginner plays one room; prints the result and screenshot paths
- `npm run telemetry -- <file>`: summarise a play data download

## Rules

- Text in the game is Dutch, at reading level age 8. Interface text goes in `src/content/nl.ts`, story in `src/content/world*.ts`. Code, comments and docs are English.
- A room only uses letters that were taught up to that room; `tests/content.test.ts` checks this.
- Stars depend on accuracy only, never speed. Losing never takes anything away.
- Original characters only: no names, art or sounds from existing games.
- Nothing leaves the browser: no network requests, accounts or third-party scripts. The build is one file that works offline.
- This repository is public. Never commit play data, saved players or anything about the children. Put downloads in `telemetry/` (ignored by git), and use no personal details in commits, issues or pull requests. The one exception is the credits line in `nl.ts` (`credits`): first names only, chosen by the owner.
- Children have progress in their browser. Keep `parseProfile` able to read old saves, and never rename room, clue or achievement ids.
- Player text (names) reaches the page only through `h()`/`s()` text nodes; `markup()` is for our own drawings.

## Structure

- `public`: what search engines read next to the game: the page for parents (`gratis-typecursus`), the sitemap and the
  picture for shared links. Keep its facts true when the game changes
- `src/core`: rules, saving and play data; no screens
- `src/content/worlds.ts`: the list of worlds, and which room opens which game in the Speelhal
- `src/games`: one file per mini game, each a function from `GameApi` to `Game` (`types.ts`)
- `src/screens`, `src/ui`: screens and drawing. `play.ts` runs a room: story, practice, game, result

## Publishing

Work on a branch and open a pull request. Merging to `main` publishes to GitHub Pages, after all tests have
run side by side (about four minutes).

The owner wants every finished feature online without being asked again:

1. When all checks on the last commit are green, squash the pull request into `main`. Ask first when old saves,
   privacy or something about the children is at stake.
2. *Long test* then starts by itself on `main` and plays everything several times, without holding up publishing.
   It can also be started by hand in the Actions tab, for any branch.
3. Follow both runs to the end. When one fails, start `hotfixer` at once, bring its fix through a pull request in the
   same way, and tell the owner what was wrong.

A big change to the whole game, such as a new look for all screens, goes online switched off, with a way to
opt in. Tell the owner beforehand that a long test is coming and how long it takes. Turn it on for everybody
after that test and its fixes.

To also make a release with the offline file, raise the version with
`npm version minor --no-git-tag-version` in the pull request.

## Agents

In `.claude/agents`.

Advisers, who do not change the game:
- `learning-specialist`: does it teach touch typing?
- `movement-specialist`: hands, posture, strain and breaks
- `motivation-coach`: do children want to come back, for the right reasons?
- `telemetry-analyst`: play data to improvements

Makers and testers:
- `game-designer`: rooms, balance and story (designs, no code)
- `dutch-editor`: all Dutch text and word lists
- `playtester`: plays the build and looks at it
- `hotfixer`: repairs what fails on `main`

For a new world, follow `docs/new-world.md`: `game-designer` drafts, the first three advisers review the draft side by side, then build,
then `dutch-editor` and `playtester`. For a small change, use only the agent it concerns.

When advice conflicts: children's health first, then fun, then learning speed. A game nobody plays teaches
nothing.
