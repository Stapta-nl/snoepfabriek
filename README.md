# De Snoepfabriek

A Dutch adventure game that teaches children (8–12, complete beginners) to touch type.
Someone tore up the Recipe of a Thousand Flavours and the candy factory went dark. The
machines only listen to typed letters, and in the dark you can't look at your hands...

## Playing

```sh
npm install
npm run dev      # play while developing
npm run build    # makes dist/index.html
```

`dist/index.html` is one self-contained file: open it in a browser, no server or internet needed.
It needs a physical keyboard.

Progress is saved in that browser only. To move to another computer: *Instellingen → Speler opslaan
als bestand*, then *Speler inladen* on the start screen there.

## Code

| Folder | Contents |
| --- | --- |
| `src/content` | Story, rooms, word lists, clues, interface text (`nl.ts`) |
| `src/core` | Typing rules, profiles, saving, achievements, sound. No screens |
| `src/games` | The mini games, all behind the `Game` interface in `types.ts` |
| `src/screens`, `src/ui` | Screens, hero drawing, on-screen keyboard |

TypeScript and Vite, with no runtime framework. `npm test` also checks that no room uses a letter
that hasn't been taught yet.

To add a room, add an entry to `src/content/world1.ts`. See [docs/design.md](docs/design.md) for the
teaching plan and story (**spoilers!**).
