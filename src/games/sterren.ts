import { MORE_PICTURES, PICTURES, type Point } from '../content/clouds';
import { t } from '../content/nl';
import { freePlay, inRound } from '../content/stage';
import { sound } from '../core/audio';
import { TypedWord } from '../core/typing';
import { behind } from '../ui/backdrops';
import { DRAAK, heroMarkup } from '../ui/character';
import { markup, s, set, wordLabel } from '../ui/dom';
import { cover, jolt, moveTo, shuffled, zoom } from './fx';
import { H, W, type Game, type GameApi } from './types';

/** Pictures in one flight (more in the Bezorgronde, with at least so many letters each), seconds to look at each, and the place of the pictures in the field. */
const FLIGHT = 4, ROUND_FLIGHT = 5, ROUND_LETTERS = 14, LOOK = 2.2, LEFT = 200, TOP = 48;

/** One star for every letter after the starting point: the longest lines get extra stars. */
export function starsOn(path: readonly Point[], letters: number): Point[] {
  const points = [...path];
  const length = (i: number) => Math.hypot(points[i]![0] - points[i - 1]![0], points[i]![1] - points[i - 1]![1]);
  while (points.length - 1 < letters) {
    let longest = 1;
    for (let i = 2; i < points.length; i++) if (length(i) > length(longest)) longest = i;
    const [a, b] = [points[longest - 1]!, points[longest]!];
    points.splice(longest, 0, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
  }
  return points;
}

/** Fly from star to star and draw a picture in the sky. No clock, no losing. */
export function sterren(api: GameApi): Game {
  // The story has its own pictures; after that they are different every time.
  const round = inRound(api.stage), again = freePlay(api.stage) || !!api.profile.stages[api.stage.id];
  const pictures = again ? shuffled([...PICTURES, ...MORE_PICTURES]).slice(0, round ? ROUND_FLIGHT : FLIGHT) : PICTURES;

  const shape = s('path', { class: 'star-shape' });
  const line = s('path', { class: 'star-line' });
  const dots = s('g'), eyes = s('g'), letters = s('g'), plate = s('g');
  const body = s('g', {}, markup(heroMarkup(api.profile.character), { transform: 'translate(0 -38) scale(.42)' }), markup(DRAAK, { transform: 'scale(.24)' }));
  const dragon = s('g', { class: 'hopper' }, body);
  const sky = s('g', { transform: `translate(${LEFT} ${TOP})` }, shape, line, dots, eyes, dragon, letters);
  const picture = s('g', {}, sky);
  const status = s('text', { x: 960, y: 44, class: 'big right', 'font-size': 32 });
  const backdrop = behind('nacht', 470);
  const el = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'field night' }, backdrop, picture, plate, status);

  let index = 0, at = 0, first = 0, rest = 0, over = false;
  let points: Point[] = [], words: string[] = [], word = new TypedWord('');
  let update = (_pos: number) => {};
  let stars: SVGGElement[] = [];

  function draw(): void {
    set(line, { d: `M${points.slice(0, at + 1).join('L')}` });
    const [x, y] = points[at]!;
    moveTo(dragon, x, y - 26);
  }

  /** Only the stars of this word have letters, so that lines may cross. */
  function write(): void {
    word = new TypedWord(words.shift()!);
    first = at;
    stars = [...word.text].map((c, i) => s('g', { class: 'star', transform: `translate(${points[first + i + 1]!.join(' ')})` }, s('circle', { r: 21 }), s('text', { y: 11, 'font-size': 31 }, c)));
    letters.replaceChildren(...[...stars].reverse());
    const label = wordLabel(word.text, 500, 456, 54);
    update = label.update;
    const half = Math.max(120, word.text.length * 20 + 30);
    plate.replaceChildren(s('g', { class: 'now' }, s('rect', { x: 500 - half, y: 408, width: half * 2, height: 76, rx: 30, class: 'plate' }), label.el));
    focus();
  }

  function focus(): void {
    stars.forEach((x, i) => x.classList.toggle('now', i === word.pos));
    api.expect(word.next);
  }

  function begin(): void {
    const now = pictures[index]!;
    words = again ? [] : [...now.words!];
    const least = Math.max(now.path.length - 1, round ? ROUND_LETTERS : 0);
    while (words.join('').length < least) words.push(api.nextWord());
    points = starsOn(now.path, words.join('').length);
    at = 0;
    set(shape, { d: '' });
    eyes.replaceChildren();
    dots.replaceChildren(...points.map(([cx, cy]) => s('circle', { cx, cy, r: 6, class: 'star-dot' })));
    status.textContent = `${index + 1}/${pictures.length}`;
    draw();
    write();
  }

  /** The drawing comes alive, and its name is shown large. */
  function finished(): void {
    const now = pictures[index]!;
    set(shape, { d: `M${points.join('L')}Z` });
    letters.replaceChildren();
    dots.replaceChildren();
    eyes.replaceChildren(...(now.eyes ?? []).map(([x, y]) => s('g', {}, s('circle', { cx: x, cy: y, r: 15, fill: '#fff' }), s('circle', { cx: x + 3, cy: y + 2, r: 7, fill: '#2a1430' }))));
    plate.replaceChildren(s('text', { x: 500, y: 458, class: 'big pop-in', 'font-size': 54 }, t.starDone(now.name)));
    jolt(picture, 'alive');
    sound.power();
    api.expect('');
    if (++index >= pictures.length) { over = true; return api.finish(true); }
    rest = LOOK;
  }

  begin();
  return {
    el,
    fit(aspect) {
      const see = zoom(el, aspect, 185, 0, 630, 492, 0.5);
      cover(backdrop, 470, aspect ? see : undefined);
      set(status, aspect ? { x: see.right - 12, y: see.top + 36 } : { x: 960, y: 44 });
    },
    get linger() { return over ? 2.2 : 1; },
    key(ch) {
      if (over || rest > 0 || ch === ' ') return;
      const star = stars[word.pos]!;
      if (!word.type(ch)) {
        api.miss(word.next, ch);
        jolt(body, 'wobble');
        return;
      }
      star.classList.add('reached');
      update(word.pos);
      api.hit(ch);
      at++;
      draw();
      if (!word.done) return focus();
      if (words.length) return write();
      finished();
    },
    tick(dt) { if (rest > 0 && (rest -= dt) <= 0) begin(); },
  };
}
