import type { Look } from '../rules/look';
import type { Wardrobe } from '../render/actor';
import { type Shot, portrait } from '../render/portrait';

type Child = Node | string | number | false | null | undefined | Child[];
type Props = Record<string, unknown>;

/** Builds an element. `on*` props are listeners, `class` and `data-*` are attributes, the rest are properties. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || (v === false && !k.startsWith('aria-'))) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v as EventListener);
    else if (k === 'class' || k === 'role' || k === 'style' || k === 'for' || k.startsWith('data-') || k.startsWith('aria-')) el.setAttribute(k, String(v));
    else Object.assign(el, { [k]: v });
  }
  const append = (c: Child): void => { if (Array.isArray(c)) c.forEach(append); else if (c !== false && c !== null && c !== undefined) el.append(c instanceof Node ? c : String(c)); };
  children.forEach(append);
  return el;
}

/** A portrait image that fills in once the studio has taken it. */
export function face(look: Look, gear: Wardrobe = {}, shot: Shot = 'bust', alt = ''): HTMLImageElement {
  const img = h('img', { class: 'face ' + (typeof shot === 'string' ? shot : 'full'), alt, draggable: false });
  void portrait(look, gear, shot).then((url) => { img.src = url; });
  return img;
}

export const pips = (n: number, of = n) => h('span', { class: 'pips', 'aria-label': `${n} action${n === 1 ? '' : 's'}` }, Array.from({ length: of }, (_, i) => h('i', { class: i < n ? 'on' : '' })));
export const percent = (x: number) => `${Math.round(x * 100)}%`;
export const signed = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
export const present = (...xs: (HTMLElement | null | false)[]) => xs.filter((x): x is HTMLElement => !!x);
