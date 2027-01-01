import { ANIMALS, type Animal } from '../content/animals';
import { t } from '../content/nl';
import { HORN } from '../content/volcano';
import { sound } from '../core/audio';
import { chooseTarget, isCapital, suggested, TypedWord } from '../core/typing';
import { animalMarkup } from '../ui/animals';
import { behind } from '../ui/backdrops';
import { heroMarkup, MOL } from '../ui/character';
import { markup, s, set } from '../ui/dom';
import { differentWords } from './choices';
import { cover, floatText, jolt, moveTo, shuffled, zoom } from './fx';
import { H, W, type Game, type GameApi } from './types';

/** Every ride: two words, a switch where the player chooses an animal, and the horn. */
const RIDES = 4;
const RIDE = ['word', 'word', 'switch', 'horn'] as const, NAMED = ['word', 'name', 'switch', 'horn'] as const;
/** One letter is one sleeper. The next letter always waits at the same place on screen. */
const STEP = 60, NEXT = 545, RAIL = 372, BRANCH = -112;

interface Piece { word: TypedWord; at: number; tiles: SVGGElement[]; box: SVGGElement; animal?: Animal; rider?: SVGGElement }

/** Lay the track letter by letter, choose who comes along, and toot. In the tower everybody has a name tag and the track climbs. No clock, no losing. */
export function trein(api: GameApi): Game {
  const named = !!api.stage.names, horn = api.stage.horn ?? HORN, ride = named ? NAMED : RIDE;
  const track = s('g', { class: 'rails' });
  const rails = s('g'), pieces = s('g');
  const zoo = shuffled(ANIMALS);
  const sweets = Array.from({ length: 44 }, (_, i) => `<circle cx="${i * 210 - 900}" cy="${430 + (i * 37) % 50}" r="${10 + (i * 7) % 12}" fill="${['#ff8fb3', '#ffd23f', '#35d6b5'][i % 3]}"/>`).join('');
  track.append(markup(sweets), s('path', { d: `M-1600 ${RAIL + 12}H${-STEP / 2}`, class: 'rail' }), rails, pieces);

  const wagons = Array.from({ length: RIDES }, (_, i) => s('g', { transform: `translate(${-92 * (i + 1) - 14} 0)` },
    markup(`<path d="M-44-34H44L38 6H-38Z" fill="${['#ff4f79', '#4aa8ff', '#ffd23f', '#35d6b5'][i]}" stroke="#2a1430" stroke-width="4" stroke-linejoin="round"/><circle class="wheel" cx="-22" cy="12" r="11"/><circle class="wheel" cx="22" cy="12" r="11"/><path d="M44-4H62" stroke="#2a1430" stroke-width="6"/>`)));
  const loco = markup(`<g transform="translate(-30 -70) scale(.62)">${MOL}</g><g transform="translate(12 -68) scale(.5)">${heroMarkup(api.profile.character)}</g>
    <path d="M-56-46H32V-26H62Q74-16 70 8H-56Z" fill="#ff4f79" stroke="#2a1430" stroke-width="4" stroke-linejoin="round"/><path d="M44-26V-62H40L36-76H66L62-62H58V-26Z" fill="#ffd23f" stroke="#2a1430" stroke-width="4" stroke-linejoin="round"/>
    <circle class="wheel" cx="-34" cy="12" r="13"/><circle class="wheel" cx="4" cy="12" r="13"/><circle class="wheel" cx="42" cy="12" r="13"/>`);
  const train = s('g', { transform: `translate(${NEXT - 118} ${RAIL - 14})` }, ...wagons, s('g', { class: 'chug' }, loco));
  const status = s('text', { x: 500, y: 56, class: 'big', 'font-size': 34 }, t.trainStart);
  const backdrop = behind(named ? 'toren' : 'vulkaan', RAIL + 14);
  let shape: number | undefined;
  const el = s('svg', { viewBox: `0 0 ${W} ${H}`, class: named ? 'field tower' : 'field volcano' }, backdrop, named ? s('g', { transform: `rotate(-4 ${NEXT} ${RAIL})` }, track, train) : s('g', {}, track, train), status);

  /** What comes next: one piece of track, or two at a switch. */
  const queue: Piece[][] = [];
  let end = 0, made = 0, picked = 0, over = false;

  function lay(word: TypedWord, y = 0, animal?: Animal, gold = false): Piece {
    const box = s('g', { class: 'fork' });
    const tiles = [...word.text].map((c, i) => {
      const tile = s('g', { class: 'tile' }, s('rect', { x: -26, y: -34, width: 52, height: 60, rx: 13, class: gold ? 'plate gold' : 'plate' }), s('text', { y: 12, 'font-size': 42 }, c), isCapital(c) && s('text', { y: -40, 'font-size': 34, class: 'cap-mark' }, '⇧'));
      box.append(s('g', { transform: `translate(${i * STEP} ${RAIL - 50})` }, tile));
      return tile;
    });
    const rider = animal && s('g', { class: 'slide' }, markup(animalMarkup(animal), { transform: 'scale(.85)' }));
    if (rider) { moveTo(rider, word.text.length * STEP + 30, RAIL - 50); box.append(rider); }
    moveTo(box, end * STEP, y);
    pieces.append(box);
    return { word, at: end, tiles, box, animal, rider };
  }

  /** Lays track until two parts are known. Behind a switch nothing is known yet. */
  function plan(): void {
    while (queue.length < 2 && (queue.at(-1)?.length ?? 1) === 1 && made < RIDES * ride.length) {
      const kind = ride[made++ % ride.length]!;
      if (kind === 'switch') queue.push(differentWords(api, 2, [], named ? api.nextName : api.nextWord).map((w, i) => lay(w, i ? 0 : BRANCH, zoo.shift())));
      else {
        const piece = lay(new TypedWord(kind === 'horn' ? horn : kind === 'name' ? api.nextName() : api.nextWord()), 0, undefined, kind === 'horn');
        queue.push([piece]);
        end += piece.word.text.length + 1;
      }
    }
  }

  /** The other branch disappears, and the chosen animal goes to sit further down the line. */
  function choose(piece: Piece): void {
    const other = queue[0]!.find((x) => x !== piece)!;
    other.box.classList.add('gone');
    setTimeout(() => other.box.remove(), 350);
    zoo.push(other.animal!);
    moveTo(piece.box, piece.at * STEP, 0);
    queue[0] = [piece];
    end = piece.at + piece.word.text.length + 1;
    plan();
    moveTo(piece.rider!, (end - piece.at) * STEP + 6, RAIL - 50);
    end += 2;
  }

  /** Rails under everything up to step `to`, and the train rolls there. */
  function roll(from: number, to: number): void {
    for (let i = from; i < to; i++) rails.append(s('g', { transform: `translate(${i * STEP} ${RAIL})` }, s('rect', { x: -9, y: 8, width: 18, height: 18, rx: 4, class: 'sleeper' }), s('path', { d: `M${-STEP / 2 - 1} 12H${STEP / 2 + 1}`, class: 'rail' })));
    moveTo(track, NEXT - to * STEP, 0);
  }

  function puff(): void {
    const cloud = s('circle', { cx: NEXT - 66, cy: RAIL - 100, r: 17, class: 'puff' });
    el.append(cloud);
    setTimeout(() => cloud.remove(), 900);
  }

  function focus(): void {
    const now = queue[0] && suggested(queue[0]);
    queue.forEach((group, n) => group.forEach((p) => p.tiles.forEach((x, i) => {
      x.classList.toggle('now', p === now && i === p.word.pos);
      x.classList.toggle('later', n > 0);
    })));
    api.expect(now?.word.next ?? '');
  }

  /** On a small screen the track ahead matters most; at the end the whole train is in view. */
  function look(): void {
    const see = zoom(el, shape, over ? 0 : 385, 120, 650, 330, 0.75);
    set(status, shape ? { x: see.middle, y: 158 } : { x: 500, y: 56 });
    cover(backdrop, RAIL + 14, shape ? see : undefined);
  }

  let riding: Piece | undefined;
  plan();
  roll(0, 0);
  focus();

  return {
    el,
    fit(aspect) { shape = aspect; look(); },
    get linger() { return over ? 2.4 : 1; },
    key(ch) {
      if (over || ch === ' ') return;
      const now = chooseTarget(queue[0]!, ch);
      if (!now) {
        const wanted = suggested(queue[0]!)!;
        api.miss(wanted.word.next, ch);
        return jolt(wanted.tiles[wanted.word.pos]!, 'wobble');
      }
      if (!api.shift(now.word.next)) return jolt(now.tiles[now.word.pos]!, 'pulse-once');
      if (queue[0]!.length > 1) { choose(now); riding = now; }
      const i = now.word.pos;
      now.word.type(ch);
      api.hit(ch);
      now.tiles[i]!.classList.add('laid');
      roll(now.at + i, now.at + i + 1);
      if (!now.word.done) return focus();
      puff();
      queue.shift();
      status.textContent = picked ? `${picked}/${RIDES}` : '';
      if (now.word.text === horn && riding) {
        sound.horn();
        floatText(el, named ? t.trainHello : t.trainHorn, 580, 210);
        riding.box.remove();
        wagons[picked]!.prepend(s('g', { transform: 'translate(0 -52) scale(.62)' }, markup(animalMarkup(riding.animal!), { class: 'pop-in' })));
        riding = undefined;
        status.textContent = `${++picked}/${RIDES}`;
      } else sound.pop();
      plan();
      const next = queue[0]?.[0];
      roll(now.at + now.word.text.length, next?.at ?? end);
      focus();
      if (next) return;
      over = true;
      look();
      status.textContent = t.trainDone;
      roll(end, end + 12);
      api.finish(true, [], { passengers: picked });
    },
    tick() {},
  };
}
