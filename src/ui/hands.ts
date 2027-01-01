import { markup, s, set } from './dom';

const INK = '#2a1430';

/** How one hand is held. Everything is for the left hand as you see your own palm; the right hand is its mirror image. */
export interface Pose {
  /** How far each finger is stretched, index to little finger: 0 is a fist, 1 is straight. One number is for all. */
  e?: number | [number, number, number, number];
  /** How far the fingers are apart: 0 closed, 1 like a star. */
  spread?: number;
  /** Away from the palm, over the palm, against a fingertip (0 is the index finger), or the place of its tip. */
  thumb?: 'out' | 'in' | 0 | 1 | 2 | 3 | [number, number];
  /** Towards the other hand, down, and turned inwards in degrees. */
  x?: number; y?: number; rot?: number;
  /** 1 shows the palm, -1 the back of the hand. */
  turn?: number;
}
/** Both hands the same, or left and right. */
export type Poses = Pose | [Pose, Pose];

const BASE = [[-40, 2], [-13, -6], [14, -4], [40, 8]] as const;
const LENGTH = [90, 104, 96, 74];
const SPLAY = [-15, -5, 6, 18];
const THUMBS = { out: [-104, 2], in: [4, 34] } as const;
const FINGERS = ['i', 'm', 'r', 'p'];

const tip = (i: number, e: number, spread: number): [number, number] => {
  const angle = (SPLAY[i]! * spread * Math.PI) / 180, length = 14 + (LENGTH[i]! - 14) * e;
  return [BASE[i]![0] + Math.sin(angle) * length, BASE[i]![1] - Math.cos(angle) * length];
};

/** A pose as a list of numbers, so that the hand can glide from one to the next. */
function numbers({ e = 1, spread = 0.5, thumb = 'out', x = 0, y = 0, rot = 0, turn = 1 }: Pose): number[] {
  const all = typeof e === 'number' ? [e, e, e, e] : e;
  const at = typeof thumb === 'number' ? tip(thumb, all[thumb]!, spread) : typeof thumb === 'string' ? THUMBS[thumb] : thumb;
  return [x, y, rot, turn, spread, ...at, ...all];
}

function hand(right: boolean, color: string) {
  const line = (width: number, stroke: string) => s('path', { fill: 'none', stroke, 'stroke-width': width, 'stroke-linecap': 'round' });
  const finger = (f: string) => {
    const lines = [line(35, INK), line(26, color)], nail = s('circle', { r: 9, class: 'fingertip', 'data-f': f });
    return { lines, nail, el: s('g', {}, ...lines, nail) };
  };
  const side = right ? 'r' : 'l';
  const fingers = FINGERS.map((f) => finger(side + f)), thumb = finger('th');
  const palm = markup(`<path d="M-56 6Q-54-12-36-12H34Q56-12 56 10L48 84Q44 108 20 108H-20Q-44 108-50 84Z" fill="${color}" stroke="${INK}" stroke-width="6"/><path class="palm-lines" d="M-28 92Q-8 66-20 36M-8 30Q16 42 40 26" fill="none" stroke="${INK}" stroke-opacity=".22" stroke-width="5" stroke-linecap="round"/>`);
  const el = s('g', { class: 'big-hand' }, ...fingers.map((f) => f.el), palm, thumb.el);
  const lines = palm.querySelector('.palm-lines')!;
  const draw = (v: number[]) => {
    const [x, y, rot, turn, spread, tx, ty] = v as [number, number, number, number, number, number, number];
    const place = (f: ReturnType<typeof finger>, d: string, [cx, cy]: [number, number]) => { f.lines.forEach((l) => set(l, { d })); set(f.nail, { cx, cy }); };
    fingers.forEach((f, i) => { const [a, b] = tip(i, v[7 + i]!, spread); place(f, `M${BASE[i]![0]} ${BASE[i]![1]}L${a} ${b}`, [a, b]); });
    place(thumb, `M-40 74Q${Math.min(-58, tx)} ${(ty + 74) / 2} ${tx} ${ty}`, [tx, ty]);
    set(lines, { visibility: turn > 0 ? 'visible' : 'hidden' });
    // Never quite flat: a width of zero cannot be drawn.
    const wide = Math.abs(turn) < 0.08 ? 0.08 : turn;
    set(el, { transform: `translate(${right ? 660 - x : 340 + x} ${330 + y}) scale(${right ? -1.5 : 1.5} 1.5) rotate(${rot}) scale(${wide} 1)` });
  };
  return { el, draw };
}

/** Two big hands that show a finger exercise, for a picture of 1000 by 560. `stop` them when the screen goes. */
export function bigHands(color: string) {
  const hands = [hand(false, color), hand(true, color)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let goal = [numbers({}), numbers({})], now = goal.map((g) => [...g]);
  let last = performance.now(), frame = 0;
  const draw = () => hands.forEach((h, i) => h.draw(now[i]!));
  const loop = (time: number) => {
    const part = still ? 1 : 1 - Math.exp(-Math.max(0, time - last) / 110);
    last = time;
    now = now.map((list, i) => list.map((v, n) => v + (goal[i]![n]! - v) * part));
    draw();
    frame = requestAnimationFrame(loop);
  };
  draw();
  frame = requestAnimationFrame(loop);
  return {
    el: s('g', { class: 'hands' }, ...hands.map((h) => h.el)),
    show(poses: Poses): void { goal = (Array.isArray(poses) ? poses : [poses, poses]).map(numbers); },
    stop(): void { cancelAnimationFrame(frame); },
  };
}
