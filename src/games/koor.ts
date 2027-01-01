import { t } from '../content/nl';
import { inRound } from '../content/stage';
import { sound } from '../core/audio';
import { TypedWord } from '../core/typing';
import { COLORS } from '../content/character';
import { behind } from '../ui/backdrops';
import { heroMarkup } from '../ui/character';
import { markup, s, set, wordLabel } from '../ui/dom';
import { differentWords } from './choices';
import { cover, floatText, jolt, zoom } from './fx';
import { H, W, type Game, type GameApi } from './types';

const WORDS = 4;
/** A gap this close to the player's usual gap counts as in time. */
const STEADY = 0.35;
const FROG_X = [120, 270, 420, 570, 720];
const PLAYBACK_SECONDS = 6;

/** A choir of frogs: every letter is a note. Steady typing adds a voice, uneven typing costs nothing. */
export function koor(api: GameApi): Game {
  const LINES = inRound(api.stage) ? 5 : 4;
  const palette = Object.values(COLORS);
  const frogs = FROG_X.map((x, i) => {
    const color = palette[(i * 2 + 1) % palette.length]!;
    const name = Object.keys(COLORS).find((k) => COLORS[k] === color)!;
    const body = markup(heroMarkup({ shape: 'kikker', color: name, eyes: i % 2 ? 'blij' : 'rond', mouth: 'oeps', hat: 'geen', extra: 'geen' }), { class: 'frog grey' });
    return { body, el: s('g', { transform: `translate(${x} ${i % 2 ? 300 : 272})` }, s('ellipse', { cy: 58, rx: 70, ry: 17, class: 'leaf' }), body) };
  });
  const hero = markup(heroMarkup(api.profile.character));
  const sheet = s('g');
  const backdrop = behind('moeras', 330);
  const choir = s('g', {}, ...frogs.map((f) => f.el), s('g', { transform: 'translate(885 262) scale(1.15)' }, hero));
  /** On a small screen the four words stand in two rows. */
  let small = false;
  const el = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'field swamp' }, backdrop, choir, sheet);

  const song: number[] = [];
  const gaps: number[] = [];
  let line = 0, at = 0, time = 0, last = -1, steady = 0, over = false, remembered = true;
  let words: { word: TypedWord; label: ReturnType<typeof wordLabel>; plate: SVGElement; cover?: SVGElement; box: SVGGElement }[] = [];

  function sing(ch: string, voices = 1): void {
    // Neighbouring letters of the alphabet get neighbouring notes, always in tune.
    const note = ch.charCodeAt(0) - 97;
    sound.note(note, voices);
    const frog = frogs[note % frogs.length]!;
    jolt(frog.body, 'sing');
    const mark = s('text', { x: FROG_X[note % frogs.length]!, y: 205, class: 'note', 'font-size': 38 + voices * 8 }, voices > 1 ? '♫' : '♪');
    choir.append(mark);
    setTimeout(() => mark.remove(), 900);
  }

  const easy = (w: string) => w.length >= 3 && w.length <= 5;

  function newLine(): void {
    const list = differentWords(api, WORDS - 1);
    // A short word is best to remember.
    list.sort((a, b) => Number(!easy(a.text)) - Number(!easy(b.text)));
    list.push(new TypedWord(list[0]!.text));
    words = list.map((word, i) => {
      const label = wordLabel(word.text, 0, 443, word.text.length > 7 ? 32 : 42);
      const plate = s('rect', { x: -112, y: 392, width: 224, height: 78, rx: 26, class: 'plate' });
      const cover = i === WORDS - 1 ? s('g', { class: 'cover' }, s('rect', { x: -112, y: 392, width: 224, height: 78, rx: 26, class: 'leaf' }), s('text', { y: 443, 'font-size': 36 }, '🍃 ?')) : undefined;
      return { word, label, plate, cover, box: s('g', {}, plate, label.el, cover) };
    });
    at = 0;
    sheet.replaceChildren(...words.map((w) => w.box));
    arrange();
    frogs.forEach((f, i) => f.body.classList.toggle('grey', i > line));
    focus();
    if (line === 0) floatText(el, t.koorStart, 440, 120);
  }

  function arrange(): void {
    words.forEach((w, i) => set(w.box, { transform: small ? `translate(${i % 2 ? 622 : 378} ${i > 1 ? -78 : -172})` : `translate(${130 + i * 247} 0)` }));
  }

  function focus(): void {
    words.forEach((w, i) => { w.plate.classList.toggle('now', i === at); w.plate.classList.toggle('waiting', i > at); });
    const now = words[at]!;
    // The covered word is typed from memory.
    api.expect(now.word.next, !!now.cover && !now.cover.classList.contains('open'));
  }

  function playback(): void {
    const step = Math.min(180, (PLAYBACK_SECONDS * 1000) / song.length);
    song.forEach((code, i) => setTimeout(() => { if (el.isConnected) sing(String.fromCharCode(code), 2); }, 500 + i * step));
    api.finish(true, remembered ? ['memory'] : [], { steady: Math.round((steady / Math.max(1, song.length)) * 100) });
  }

  newLine();
  return {
    el,
    fit(aspect) {
      const see = zoom(el, aspect, 245, -5, 510, 408, 0.6);
      small = !!aspect;
      set(choir, { transform: small ? 'translate(220 6) scale(.55)' : '' });
      cover(backdrop, small ? 187 : 330, small ? see : undefined);
      arrange();
    },
    /** The song plays once more before the result. */
    get linger() { return over ? PLAYBACK_SECONDS + 0.8 : 1; },
    key(ch) {
      if (over || ch === ' ') return;
      const now = words[at]!;
      if (!now.word.type(ch)) {
        if (now.cover) { now.cover.classList.add('open'); remembered = false; }
        api.miss(now.word.next, ch);
        last = -1;
        return focus();
      }
      api.hit(ch);
      const usual = [...gaps].sort((a, b) => a - b)[gaps.length >> 1];
      // Reading or remembering a new word takes time, so its first letter does not count.
      const gap = last < 0 || now.word.pos === 1 ? undefined : time - last;
      const inTime = gap !== undefined && usual !== undefined && Math.abs(gap - usual) <= usual * STEADY;
      if (gap !== undefined && gap < 3) { gaps.push(gap); if (gaps.length > 12) gaps.shift(); }
      last = time;
      if (inTime) { steady++; jolt(hero, 'sing'); }
      sing(ch, inTime ? 2 : 1);
      song.push(ch.charCodeAt(0));
      now.label.update(now.word.pos);
      if (now.word.done) {
        now.cover?.classList.add('open');
        now.plate.classList.add('sung');
        if (++at >= WORDS) {
          if (++line >= LINES) {
            over = true;
            frogs.forEach((f) => f.body.classList.remove('grey'));
            floatText(el, '🎶', 440, 120);
            return playback();
          }
          return newLine();
        }
      }
      focus();
    },
    tick(dt) { time += dt; },
  };
}
