# Design

**Spoilers: this page gives away the culprit.**

## Principles

- **Game first.** Typing is how you act in the world, never an exercise next to it.
- **Accuracy over speed.** Stars depend only on accuracy (85% for two, 95% for three). Children set the pace themselves.
- **Losing costs nothing.** Practice always counts, and best scores never go down.
- **Eyes up.** New letters are introduced by finger. The keyboard can be hidden; it returns briefly after a mistake.
- **Quiet help.** Words with letters a child often misses come up more often.
- **Private.** No accounts or server. Play data stays in the browser unless a parent downloads it.

## Mini games

| Game | Feel | Typing |
| --- | --- | --- |
| Splash | Paint territory against a rival | Letters and pairs |
| Hap | Inhale falling sweets, release a super move | Letters, space bar |
| Kart | Race with items | A stream of words |
| Codedeur | Guess the word with coloured marks and nuggets | Recall without key hints |
| Baas | Dodge, jump, throw back, a weak moment | Words under light pressure |

The games of worlds 2 and 3 are described below.

All characters are original; other games are inspiration for the feel only.

## Worlds

Worlds 1, 2 and 3 are built. The rest is the plan. To build the next one, start with [new-world.md](new-world.md).

| World | New letters | Mystery |
| --- | --- | --- |
| 1 De Donkere Fabriek | f j d k s l a | Someone who can't taste any more turned the Kolos grey |
| 2 Het Limonademoeras | e n, i r, g h | Drop admits he fell asleep and lost his keys |
| 3 De Chocoladevulkaan | t u o w m | Dora once sent a taster away |
| 4 De Suikerspinwolken | b v p c z | The taster's old diary |
| 5 Het Droplabyrint | q x y , . | The Grey Blob is made of forgotten flavours |
| 6 De Toren van Smaken | capitals, sentences | Meeting the thief |

**The thief** is Florus Grijs, once the factory's best taster, who lost his sense of taste and hoped
the recipe would bring it back. The spoon marked F in world 1 is his. In the end the children type
their own recipe and invent the first flavour he can taste again.

## World 2: Het Limonademoeras

Made after the first playtest, which asked for more different games, free choice, animals and play without
a clock.

| Room | Game | Verb | Letters | How it works |
| --- | --- | --- | --- | --- |
| w2-lelies | sprong | choose | e n | Hop across lily pads: each hop offers two words; longer words carry a firefly. Cannot be lost |
| w2-koor | koor | make music | i r | Every letter is a note in a pentatonic scale; a steady rhythm adds a voice. The fourth word of each line repeats the first from memory. Cannot be lost |
| w2-bellen | bellen | rescue | | Animals float up in bubbles; type to free them |
| w2-brouw | brouw | create | g h | Choose ingredients, stir with giggle spells, name the lemonade; bottles are kept in the book. Cannot be lost |
| w2-lantaarn | lantaarn | search | | Words move a lantern over a dark picture; warmer or colder until four pieces are found. Cannot be lost |
| w2-reiger | wie | deduce | | Who took the keys? Type the animals that do not fit the clue. Cannot be lost |
| w2-baas | boss | dodge, jump, throw | | De Grote Gorgel, three phases |

- **Choice rule:** options on screen start with different letters, and the first letter picks one. One option is always suggested.
- **Bosses act.** They move, telegraph an attack, and typing makes the hero dodge, jump or throw. The Kauwgomkolos uses the same engine.
- **"Met de klok" or "Op jouw beurt".** One switch per player. Opponents then move on key presses instead of a clock. Same stars and clues.
- After world 1, three of the new games open in the Speelhal straight away, with the letters known so far.

## World 3: De Chocoladevulkaan

Designed before children had played world 2, so it keeps to what worked and has no room with new letters and a clock.

| Room | Game | Verb | Letters | How it works |
| --- | --- | --- | --- | --- |
| w3-trein | trein | build | t u | Every letter is a sleeper. At each switch two words lead to two animals; the chosen one rides along after `tuut`. Cannot be lost |
| w3-regen | hap | catch | | Bonbons shoot out of the crater: whole words, 16 to eat |
| w3-bonbon | bonbon | serve | o w | An animal thinks of two pictures; find the word on one of three tins. The last guest lets the child decide. Cannot be lost |
| w3-mijn | lantaarn | search | m | Five scraps make one photo: Dora and somebody without a face. Cannot be lost |
| w3-theater | theater | make sentences | | Who, what and where make a silly sentence that is acted out. Cannot be lost |
| w3-deur | door | deduce | | The taster's favourite flavour: *honing*, from a ticket, a bee and a receipt |
| w3-baas | boss | dodge, duck, shield, cool down | | De Fonduedraak has a burning mouth; throw ice. Against fire, type a short sentence |

- **Story:** Dora sent her taster away when he could no longer taste, and never asked his name. Spekkie answers her the way he answered Drop: telling is good, and now they look for him together.
- **Reading first in the bar.** The picture is the task, so the first keys of all three tins light up: where they are, not which one is right. After 4 seconds, two wrong first letters or one wrong tin, the right one wiggles. A wrong tin only shows what is in it.
- **The space bar** is part of a sentence. A forgotten or wrong space is no mistake; the word gives a nudge and the key moves.
- **Sentences under fire** get more time per letter than words, the first one waits for the first letter, half a shield saves the heart, and a finished shield gives 1.5 seconds of rest.
- **Finger load:** no words with M next to U or N next to U (one finger jumping two rows). `wow` ties only two of the five ribbons, because it is all ring fingers. The theatre pauses 3 seconds after an act.

## The opening screen

The game opens like an arcade cabinet: real mini games play by themselves, one after the other (`src/screens/attract.ts`).

- **A demo you can grab.** A simulated player types like a practised child, with a mistake now and then. Any letter or the space bar takes over, in the same game and at the same point.
- **A fair handover.** The key that takes over is a hit if it was the right one and never a mistake. The game stands still until the next letter (at most 3 seconds) and goes on at a gentle pace that follows the player. Winning or losing, the end is friendly.
- **One idea at a time.** Captions are above the game, never over it, and appear when they are happening: a mistake, a golden word, a full bar.
- **Your own hero is always one click away.** The latest five players, *Nieuwe speler* and the home screen are next to the demo, also by Tab. Escape goes to the home screen, which stays calm: no demo starts there by itself.
- **Nobody there?** After 20 seconds without a key (40 on the end screen) the demo goes on.
- **No trace.** Demo rounds use a player that is never saved: no stars, streak, breaks or play data. The demo is silent until somebody joins in.
- **No spoilers.** Only games and story from world 1, and never who did it.

## Keeping it going

- **Show, don't tell.** Moving characters in illustrated scenes play out the story, with at most 70 characters per speech bubble. Scenes and practice are skipped when a room is replayed.
- **The pace follows the child.** With tempo *Vanzelf* (the default), each mini game keeps its own pace: up while at least 93% of recent letters are right, faster when the child is clearly ahead of the game, down below 88%, and down at once after a lost heart. It never speeds up while letters are brand new.
- **No walls.** Winning is enough to go on, whatever the accuracy. After losing a room twice a secret passage opens: the story continues, the clue comes along, and the room can be won later.
- **Speelhal.** Every mini game found in the story can be played freely, with random words from all known letters, leaning towards weak and rare ones. Never a fixed text.
- **Progress on a plateau.** Each letter that is right first time is a sweet, and sweets raise the *snoepniveau*. Mastery looks at the last 30 tries only and is never taken away.
- **Fading help.** Keys light up at once while a letter is new, after 1.5 seconds once it goes well, and after 2.5 seconds once mastered. A mistake brings the light back for three turns.
- **Finger load.** Dutch leans on the A, so words where one letter dominates come up less, and machine codes give F and J extra turns. Aim for at most about a quarter A in world 1. Fast bursts use index and middle fingers only.
- **Daily streak.** One game a day, won or lost, is enough. A streak starts with two spare sweets, which save missed days, and every second day earns one back (at most two), so school-day players keep theirs. A broken streak starts again with a welcome; the record stays.
- **Movement breaks.** After six minutes of typing, or four games lasting at least four minutes: one big move, one stretch, one to loosen up, then a posture line. Skipping is fine. From the third break of the day, the game suggests stopping.
- **Riddles anyone can crack.** Each guess gets coloured marks (right place, other place, not in it). Each wrong guess also gives a nugget: first hints, then letters.
