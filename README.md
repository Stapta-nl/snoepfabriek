# De Snoepfabriek

A Dutch adventure game that teaches children (8–12, complete beginners) to touch type.
Someone tore up the Recipe of a Thousand Flavours and the candy factory went dark. The
machines only listen to typed letters, and in the dark you can't look at your hands...

## Playing

The latest version is at <https://stapta-nl.github.io/snoepfabriek/>. Each
[release](https://github.com/Stapta-nl/snoepfabriek/releases) has a `snoepfabriek.html` that works offline.
Parents find an explanation at <https://stapta-nl.github.io/snoepfabriek/gratis-typecursus/>.

To run it from source:

```sh
npm install
npm run dev      # play while developing
npm run build    # makes dist/index.html
```

`dist/index.html` is one self-contained file: open it in a browser, no server or internet needed.
Learning to touch type takes a physical keyboard. To try the game, a phone or tablet is enough: tap the keys on the screen.

Games with opponents can be played *Met de klok* or *Op jouw beurt*, where nothing moves until the child types.
Stars are the same.

After world 2, *De Bezorgronde* is there for every day: three short deliveries in about five minutes, with words that fit what this
child finds hard, and a race against their own earlier rides. Each round builds something in a village.

Progress is saved in that browser only. To move to another device: *Instellingen → Speler opslaan
als bestand*, then *Speler inladen* on the start screen there.

## Healthy playing

After every two or three minutes of typing there is a small finger, wrist or eye exercise, and after five minutes a movement break. After about fifteen to twenty minutes the game suggests stopping.
Feet on the floor or on a box, shoulders loose, wrists straight. If typing hurts or fingers tingle, stop, and
ask a doctor if it doesn't go away. The game can't see fingers or eyes: watch whether the index fingers go back
to F and J.

## Play data

*Instellingen → Voor ouders → Speelgegevens downloaden* saves scores, mistakes, play time and ratings of
everyone on that computer. It contains no names and nothing is ever sent. Summarise it with
`npm run telemetry -- <file>`, or give it to Claude. Don't commit it: this repository is public.

## Code

| Folder | Contents |
| --- | --- |
| `src/content` | Story, rooms, word lists, clues, interface text (`nl.ts`) |
| `src/core` | Typing rules, profiles, saving, achievements, sound. No screens |
| `src/games` | The mini games, all behind the `Game` interface in `types.ts` |
| `src/screens`, `src/ui` | Screens, hero drawing, on-screen keyboard |

TypeScript and Vite, with no runtime framework. `npm test` also checks that no room uses a letter
that hasn't been taught yet. `npm run e2e` lets a browser play every room (first run
`npx playwright install chromium`).

To add a room, add an entry to `src/content/world*.ts`; `worlds.ts` lists the worlds and which
room opens which game in the *Speelhal*. See [docs/design.md](docs/design.md) for the
teaching plan and story, and [docs/new-world.md](docs/new-world.md) for building the next world (**spoilers!**).

## Publishing

Pull requests are tested. Merging to `main` publishes to GitHub Pages, and makes a release when the version
in `package.json` is new.
