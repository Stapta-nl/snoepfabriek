import { t } from '../content/nl';
import type { Line } from '../content/world1';
import { portrait } from './character';
import { h } from './dom';

/** Story text, one line at a time. Space or Enter continues. */
export function dialogue(lines: Line[], done: () => void) {
  const text = h('p', { 'aria-live': 'polite' });
  const name = h('strong');
  const face = h('div', { class: 'face' });
  let i = 0;
  const draw = () => {
    const line = lines[i]!;
    face.replaceChildren(portrait(line.who));
    name.textContent = t.speakers[line.who];
    text.textContent = line.text;
  };
  const advance = () => { if (++i < lines.length) draw(); else done(); };
  const el = h('div', { class: 'dialogue' }, face,
    h('div', { class: 'bubble' }, name, text, h('div', { class: 'row end' },
      h('button', { class: 'btn quiet', onclick: done }, t.skip),
      h('button', { class: 'btn primary', onclick: advance, title: t.nextHint }, t.next))));
  draw();
  return {
    el,
    onKey(e: KeyboardEvent) {
      if (e.key !== ' ' && e.key !== 'Enter') return;
      e.preventDefault();
      if (!e.repeat) advance();
    },
  };
}
