import type { Character } from '../content/character';
import { t } from '../content/nl';
import type { Actor, Backdrop, Beat, Cue } from '../content/story';
import { sound } from '../core/audio';
import { backdropMarkup } from './backdrops';
import { actorMarkup } from './character';
import { h, markup, s } from './dom';

const W = 1000, H = 560, FLOOR = 455;
const SCALE: Record<Actor, number> = { hero: 1.5, spekkie: 1.05, karamel: 1.55, drop: 1.45, kolos: 1.05, blijkolos: 1.05, vlek: 1.5, schim: 1.3, gorgel: 1.05, reiger: 1.7, kikker: 1.5, mol: 1.45, draak: 1.05, bui: 1.05, poes: 2, slaappoes: 2, kleurvlek: 1.05, huilvlek: 1.05, florus: 1.55, slurper: 1.05 };
/** Height above the floor point where the speech bubble starts. */
const HEAD: Record<Actor, number> = { hero: 215, spekkie: 125, karamel: 200, drop: 165, kolos: 290, blijkolos: 290, vlek: 120, schim: 150, gorgel: 290, reiger: 215, kikker: 160, mol: 180, draak: 290, bui: 290, poes: 250, slaappoes: 250, kleurvlek: 280, huilvlek: 280, florus: 200, slurper: 290 };
/** Feet of the drawing, so that everybody stands on the floor. */
const FEET: Record<Actor, number> = { hero: 58, spekkie: 44, karamel: 54, drop: 50, kolos: 124, blijkolos: 124, vlek: 30, schim: 48, gorgel: 124, reiger: 60, kikker: 58, mol: 54, draak: 124, bui: 124, poes: 54, slaappoes: 54, kleurvlek: 112, huilvlek: 112, florus: 54, slurper: 124 };
const LETTER_MS = 26;
const SILENT_MS = 1100;

interface Player { el: SVGGElement; pose: SVGGElement; at: number }

const restart = (el: Element, cls: string) => {
  el.setAttribute('class', 'pose');
  void el.getBoundingClientRect();
  el.setAttribute('class', `pose ${cls}`);
};

/** Plays a story scene. Space, Enter or a click goes on; beats without text go on by themselves. */
export function playScene(set: Backdrop, beats: Beat[], hero: Character, done: () => void) {
  const actors = new Map<Actor, Player>();
  const greys = new Set<Actor>();
  const props = s('g');
  const cast = s('g');
  const shade = s('rect', { width: W, height: H, class: 'shade' });
  const world = s('g', { class: 'pose' }, markup(backdropMarkup(set)), props, shade, cast);
  const name = h('strong');
  const words = h('p', { 'aria-hidden': 'true' });
  const spoken = h('p', { class: 'visually-hidden', 'aria-live': 'polite' });
  const bubble = h('div', { class: 'speech', hidden: true }, name, words, spoken, h('span', { class: 'go', 'aria-hidden': 'true' }, '▶'));
  const el = h('div', { class: 'scene', onclick: () => advance() },
    s('svg', { viewBox: `0 0 ${W} ${H}`, 'aria-hidden': 'true' }, world), bubble,
    h('p', { class: 'scene-tap', 'aria-hidden': 'true' }, t.touch.story),
    h('button', { class: 'btn scene-skip', onclick: (e: Event) => { e.stopPropagation(); finish(); } }, t.skip));

  let i = -1, timer = 0, typing: (() => void) | undefined, ended = false;

  const place = (p: Player, x: number, y = FLOOR) => { p.el.style.transform = `translate(${x}px,${y}px)`; };

  function enter(who: Actor, at: number, from?: 'left' | 'right' | 'up'): void {
    actors.get(who)?.el.remove();
    const pose = s('g', { class: 'pose' }, markup(actorMarkup(who, hero), { transform: `scale(${SCALE[who]}) translate(0 ${-FEET[who]})` }));
    const p: Player = { el: s('g', { class: `actor${greys.has(who) ? ' grey' : ''}` }, s('ellipse', { rx: 52, ry: 9, class: 'shadow' }), pose), pose, at };
    actors.set(who, p);
    cast.append(p.el);
    if (from) {
      place(p, from === 'left' ? -160 : from === 'right' ? W + 160 : at * 10, from === 'up' ? -200 : FLOOR);
      void p.el.getBoundingClientRect();
    }
    place(p, at * 10);
  }

  function cue(c: Cue): void {
    if ('in' in c) enter(c.in, c.at, c.from);
    else if ('out' in c) { const p = actors.get(c.out); if (p) place(p, c.to === 'left' ? -200 : W + 200); actors.delete(c.out); }
    else if ('go' in c) { const p = actors.get(c.go); if (p) { p.at = c.at; place(p, c.at * 10); } }
    else if ('turn' in c) { const p = actors.get(c.turn); if (p) { p.el.remove(); actors.delete(c.turn); enter(c.into, p.at); } }
    else if ('act' in c) { const p = actors.get(c.act); if (p) restart(p.pose, `do-${c.do}`); }
    else if ('grey' in c) { if (c.on) greys.add(c.grey); else greys.delete(c.grey); actors.get(c.grey)?.el.classList.toggle('grey', c.on); }
    else if ('prop' in c) props.append(s('g', { transform: `translate(${c.at * 10} 400)` }, s('circle', { r: 62, class: 'glow' }), s('text', { class: 'prop', 'font-size': 74, 'text-anchor': 'middle', y: 26 }, c.prop), c.letter && s('text', { class: 'prop page-letter', 'font-size': 54, 'text-anchor': 'middle', y: 20 }, c.letter)));
    else if ('clear' in c) props.replaceChildren();
    else if ('light' in c) shade.classList.toggle('dark', !c.light);
    else { restart(world, 'do-quake'); sound.quake(); }
  }

  function say(who: Actor, text: string): void {
    const p = actors.get(who);
    const x = p?.at ?? 50;
    actors.forEach((a, id) => a.el.classList.toggle('talking', id === who));
    name.textContent = who === 'hero' ? t.you : t.speakers[who];
    spoken.textContent = text;
    // The invisible rest keeps the bubble at its final size while the text appears.
    const shown = h('span'), rest = h('span', { class: 'unsaid' }, text);
    words.replaceChildren(shown, rest);
    bubble.hidden = false;
    bubble.classList.remove('ready');
    bubble.style.left = `${Math.min(76, Math.max(24, x))}%`;
    // Above everybody's head, with a tail long enough to reach a small speaker.
    const top = Math.max(HEAD[who], HEAD.hero);
    bubble.style.bottom = `${((H - FLOOR + top) / H) * 100}%`;
    bubble.style.setProperty('--speaker', `${x}%`);
    bubble.style.setProperty('--reach', `${21 + (el.clientHeight * (top - HEAD[who])) / H}px`);
    bubble.style.setProperty('--tail', `${50 + (x - Math.min(76, Math.max(24, x))) * 2}%`);
    let n = 0;
    const show = (count: number) => { n = count; shown.textContent = text.slice(0, n); rest.textContent = text.slice(n); };
    const full = () => { clearInterval(timer); show(text.length); typing = undefined; bubble.classList.add('ready'); p?.el.classList.remove('talking'); };
    typing = full;
    timer = window.setInterval(() => {
      show(n + 1);
      if (n % 3 === 1 && text[n - 1] !== ' ') sound.talk(who);
      if (n >= text.length) full();
    }, LETTER_MS);
  }

  function next(): void {
    clearInterval(timer);
    clearTimeout(timer);
    const beat = beats[++i];
    if (!beat) return finish();
    bubble.hidden = true;
    actors.forEach((a) => a.el.classList.remove('talking'));
    beat.cues?.forEach(cue);
    if (beat.who && beat.text) say(beat.who, beat.text);
    else timer = window.setTimeout(next, SILENT_MS);
  }

  function advance(): void {
    if (ended) return;
    if (typing) typing();
    else next();
  }

  function stop(): void { ended = true; clearInterval(timer); clearTimeout(timer); }
  function finish(): void { if (!ended) { stop(); done(); } }

  next();
  return {
    el, stop,
    onKey(e: KeyboardEvent) {
      if (e.key !== ' ' && e.key !== 'Enter') return;
      e.preventDefault();
      if (!e.repeat) advance();
    },
  };
}
