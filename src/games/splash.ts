import { COLORS } from '../content/character';
import { t } from '../content/nl';
import { sound } from '../core/audio';
import { chooseTarget, suggested, TypedWord } from '../core/typing';
import { GREY_BLOB, heroMarkup } from '../ui/character';
import { markup, s, set, wordLabel } from '../ui/dom';
import { floatText, zoom } from './fx';
import { H, W, type Game, type GameApi } from './types';

const COLS = 9, ROWS = 5, SIZE = 86, LEFT = 190, TOP = 58;
const DURATION = 60;
const TARGETS = 5;
/** Without a clock: paint for this many letters, and a step of the Blob after every second one. */
const PAINT = 60, LETTERS_PER_STEP = 2;

interface Target { word: TypedWord; cell: number; el: SVGGElement; update(pos: number): void }

/** Paint more floor than the Grey Blob before time runs out. */
export function splash(api: GameApi): Game {
  const color = COLORS[api.profile.character.color]!;
  const owner: (0 | 1 | 2)[] = Array(COLS * ROWS).fill(0);
  /** On a high, narrow screen the floor stands upright: columns become rows. */
  let upright = false;
  const center = (c: number) => {
    const col = c % COLS, row = Math.floor(c / COLS);
    return upright ? { x: 285 + row * SIZE + SIZE / 2, y: 110 + col * SIZE + SIZE / 2 } : { x: LEFT + col * SIZE + SIZE / 2, y: TOP + row * SIZE + SIZE / 2 };
  };
  const tiles = owner.map((_, c) => {
    const { x, y } = center(c);
    return s('g', { transform: `translate(${x} ${y}) rotate(${(c * 37) % 4 * 90})` },
      s('path', { class: 'splat', d: 'M-44-36Q-20-54 6-46Q40-54 46-22Q56 6 44 34Q30 54 0 47Q-34 55-46 28Q-55 0-44-36Z' }));
  });
  const targetLayer = s('g');
  const shots = s('g');
  const hero = markup(heroMarkup(api.profile.character), { transform: 'translate(90 330) scale(1.25)' });
  const blob = markup(GREY_BLOB, { class: 'glide' });
  const mine = s('rect', { x: 190, y: 14, height: 26, rx: 13, fill: color });
  const theirs = s('rect', { y: 14, height: 26, rx: 13, fill: '#8f8a94' });
  const clock = s('text', { x: 90, y: 100, class: 'big', 'font-size': 54 });
  const floor = s('rect', { x: LEFT - 8, y: TOP - 8, width: COLS * SIZE + 16, height: ROWS * SIZE + 16, rx: 26, class: 'floor' });
  const bar = s('g', {}, s('rect', { x: 190, y: 14, width: COLS * SIZE, height: 26, rx: 13, class: 'track' }), mine, theirs);
  /** Where the paint comes from. */
  let from: readonly [number, number] = [120, 300];
  const el = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'field splash' }, floor,
    ...tiles, blob, targetLayer, shots, hero, bar, clock);

  let targets: Target[] = [];
  let time = DURATION, blobCell = COLS * ROWS - 1, blobWait = 3 / api.tempo, over = false, paintLeft = PAINT;

  function paint(cell: number, who: 1 | 2, reach: number): void {
    const cx = cell % COLS, cy = Math.floor(cell / COLS);
    owner.forEach((_, i) => {
      if (Math.abs((i % COLS) - cx) + Math.abs(Math.floor(i / COLS) - cy) > reach) return;
      owner[i] = who;
      const splat = tiles[i]!.firstElementChild as SVGPathElement;
      splat.style.fill = who === 1 ? color : '#8f8a94';
      splat.classList.add('on');
    });
    set(mine, { width: score(1) * COLS * SIZE });
    set(theirs, { width: score(2) * COLS * SIZE, x: LEFT + (1 - score(2)) * COLS * SIZE });
  }
  const score = (who: 1 | 2) => owner.filter((o) => o === who).length / owner.length;

  function addTarget(): void {
    const free = owner.map((_, i) => i).filter((i) => !targets.some((x) => x.cell === i));
    const wanted = free.filter((i) => owner[i] !== 1);
    const pool = wanted.length ? wanted : free;
    const cell = pool[Math.floor(Math.random() * pool.length)]!;
    const word = new TypedWord(api.nextWord());
    const label = wordLabel(word.text, 0, 15, word.text.length > 1 ? 38 : 46);
    const { x, y } = center(cell);
    const g = s('g', { transform: `translate(${x} ${y})`, class: 'target' }, s('circle', { r: 36 }), label.el);
    targetLayer.append(g);
    targets.push({ word, cell, el: g, update: label.update });
  }

  function refresh(): void {
    const now = suggested(targets);
    targets.forEach((x) => x.el.classList.toggle('now', x === now));
    api.expect(now?.word.next ?? '');
  }

  /** The Grey Blob takes a step and paints over what it finds. */
  function creep(): void {
    const x = blobCell % COLS, y = Math.floor(blobCell / COLS);
    const steps = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [x + dx!, y + dy!] as const)
      .filter(([nx, ny]) => nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS).map(([nx, ny]) => ny * COLS + nx);
    const fresh = steps.filter((c) => owner[c] !== 2);
    const options = fresh.length ? fresh : steps;
    blobCell = options[Math.floor(Math.random() * options.length)]!;
    const c = center(blobCell);
    set(blob, { transform: `translate(${c.x} ${c.y})` });
    paint(blobCell, 2, 0);
  }

  function end(): void {
    over = true;
    api.finish(score(1) > score(2), [], { painted: Math.round(score(1) * 100), rival: Math.round(score(2) * 100) });
  }

  for (let i = 0; i < TARGETS; i++) addTarget();
  paint(blobCell, 2, 1);
  set(blob, { transform: `translate(${center(blobCell).x} ${center(blobCell).y})` });
  if (!api.timed) { clock.textContent = `🎨 ${PAINT}`; set(clock, { 'font-size': 38 }); }
  refresh();

  return {
    el,
    fit(aspect) {
      upright = !!aspect && aspect < 0.88;
      if (upright) zoom(el, aspect, 275, 0, 450, 895); else zoom(el, aspect, 180, -64, 794, 560);
      set(floor, upright ? { x: 277, y: 102, width: ROWS * SIZE + 16, height: COLS * SIZE + 16 } : { x: LEFT - 8, y: TOP - 8, width: COLS * SIZE + 16, height: ROWS * SIZE + 16 });
      from = upright ? [345, 60] : aspect ? [250, 10] : [120, 300];
      set(hero, { transform: upright ? 'translate(335 50) scale(.78)' : aspect ? 'translate(240 -4) scale(.75)' : 'translate(90 330) scale(1.25)' });
      set(clock, upright ? { x: 655, y: 68 } : aspect ? { x: 360, y: 14 } : { x: 90, y: 100 });
      set(bar, { transform: upright ? 'translate(341 25) scale(.27 1)' : aspect ? 'translate(319 -31) scale(.67 1)' : '' });
      tiles.forEach((tile, c) => { const { x, y } = center(c); set(tile, { transform: `translate(${x} ${y}) rotate(${(c * 37) % 4 * 90})` }); });
      targets.forEach((o) => set(o.el, { transform: `translate(${center(o.cell).x} ${center(o.cell).y})` }));
      set(blob, { transform: `translate(${center(blobCell).x} ${center(blobCell).y})` });
    },
    key(ch) {
      const target = chooseTarget(targets, ch);
      if (over || ch === ' ') return;
      if (!target) { if (!api.timed) creep(); return api.miss(suggested(targets)?.word.next ?? '', ch); }
      target.word.type(ch);
      target.update(target.word.pos);
      const combo = api.hit(ch);
      if (target.word.done) {
        const { x, y } = center(target.cell);
        const mega = combo > 0 && combo % 10 < target.word.text.length;
        const shot = s('line', { x1: from[0], y1: from[1], x2: x, y2: y, stroke: color, class: 'shot' });
        shots.append(shot);
        setTimeout(() => shot.remove(), 220);
        paint(target.cell, 1, mega ? 2 : 1);
        if (mega) { sound.power(); floatText(el, t.mega, x, y); } else sound.pop();
        target.el.remove();
        targets = targets.filter((o) => o !== target);
        addTarget();
      }
      if (!api.timed) {
        clock.textContent = `🎨 ${--paintLeft}`;
        if (paintLeft % LETTERS_PER_STEP === 0) creep();
        if (paintLeft <= 0) return end();
      }
      refresh();
    },
    tick(dt) {
      if (over || !api.timed) return;
      time -= dt;
      clock.textContent = String(Math.max(0, Math.ceil(time)));
      if ((blobWait -= dt) <= 0) { blobWait = 2.2 / api.tempo; creep(); }
      if (time <= 0) end();
    },
  };
}
