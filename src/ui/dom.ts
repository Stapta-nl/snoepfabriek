type Child = Node | string | null | false | undefined;
type Attrs = Record<string, unknown>;

function build<T extends Element>(node: T, attrs: Attrs, children: Child[]): T {
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) node.addEventListener(k.slice(2), v as EventListener);
    else node.setAttribute(k, v === true ? '' : String(v));
  }
  node.append(...children.filter((c): c is Node | string => !!c));
  return node;
}

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attrs = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  return build(document.createElement(tag), attrs, children);
}

export function s<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Attrs = {}, ...children: Child[]): SVGElementTagNameMap[K] {
  return build(document.createElementNS('http://www.w3.org/2000/svg', tag), attrs, children);
}

/** Group from trusted markup only: never pass player text. */
export function markup(svg: string, attrs: Attrs = {}): SVGGElement {
  const g = s('g', attrs);
  g.innerHTML = svg;
  return g;
}

export function set(node: Element, attrs: Attrs): void {
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
}

/** SVG text that shows how far a word has been typed. */
export function wordLabel(text: string, x: number, y: number, size: number) {
  const typed = s('tspan', { class: 'typed' });
  const next = s('tspan', { class: 'next' });
  const rest = s('tspan', {});
  // A capital at the start shows that Shift goes with it. It keeps its room, so the word stays where it is.
  const arrow = /^[A-Z]/.test(text) && s('tspan', { class: 'cap-mark', 'font-size': size * 0.72 }, '⇧');
  const el = s('text', { x, y, class: 'word', 'font-size': size }, arrow, typed, next, rest);
  const update = (pos: number) => {
    // A comma or full stop is tiny, so it grows when it is its turn.
    const mark = /[.,]/.test(text[pos] ?? '');
    if (mark) next.setAttribute('font-size', String(size * 1.6)); else next.removeAttribute('font-size');
    if (arrow) arrow.classList.toggle('used', pos > 0);
    typed.textContent = text.slice(0, pos);
    next.textContent = text.slice(pos, pos + 1).replace(' ', '␣');
    rest.textContent = text.slice(pos + 1);
  };
  update(0);
  return { el, update };
}

export function modal(title: string, body: Child[], buttons: { label: string; primary?: boolean; run?: () => void }[]): HTMLDialogElement {
  const dialog = h('dialog', { 'aria-label': title, onclose: () => dialog.remove() },
    h('h2', {}, title), ...body,
    h('div', { class: 'row end' }, ...buttons.map((b) =>
      h('button', { class: b.primary ? 'btn primary' : 'btn', onclick: () => { dialog.close(); b.run?.(); } }, b.label))));
  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}
