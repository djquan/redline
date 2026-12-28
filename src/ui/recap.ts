import type { ChapterLog, Exchange } from '../story/history';
import { STORY } from '../story/story';
import { BOONS } from '../rules/boons';
import { STAMPS } from '../rules/stamps';
import { impression } from '../render/ink';
import type { Scene } from '../world/scenes';
import { type Notice, type World, MATES, buildOf } from '../story/world';
import { ABERNATHY, ALDIS, CAROL, COYLE, DENISE, DREG, GIRL, HESSA, HOB, JULES, JUNE, KEEPER, MOTHER, MOTORMAN, NETTLE, RAY, TERN, VANE, VELL, VOLUNTEERS, WET_HAT } from '../story/people';
import { passenger as AN } from '../story/barley';
import { DOT } from '../story/dot';
import { JO, MARCUS } from '../story/lost-call';
import { CALLS, LOU } from '../story/radio';
import { LEN, VIOLET } from '../story/thursday';
import { ARTHUR } from '../story/window';
import { RITA } from '../story/yard';
import { findArt } from './findArt';
import { face, h } from './dom';

// Only use names already present in a line. Unidentified voices stay anonymous.
const speakers = new Map([...MATES.map(buildOf), ...VOLUNTEERS, ABERNATHY, ALDIS, AN, ARTHUR, CAROL,
  COYLE, DENISE, DOT, DREG, GIRL, HESSA, HOB, JO, JULES, JUNE, KEEPER, LEN, LOU, MARCUS, MOTHER,
  MOTORMAN, NETTLE, RAY, RITA, TERN, VANE, VELL, VIOLET, WET_HAT].map(person => [person.name, person.look]));

// Connect calls, letters and meetings without changing the byline on the original exchange.
const aliases = new Map([
  [CALLS.open.caller, DOT.name], [CALLS.seated.caller, LEN.name], [CALLS.terminus.caller, AN.name],
  [CALLS.dean.caller, 'Sela'], [CALLS.nonstop.caller, 'Mr Saye'], [CALLS.forward.caller, 'Nell'],
  ['Marcus', MARCUS.name],
]);
const nameOf = (name: string) => name.split(' · ', 1)[0]!;
const voice = (name: string) => aliases.get(nameOf(name)) ?? nameOf(name);

function byline(name: string, needle = '') {
  const look = speakers.get(name);
  return h('b', { class: 'byline' }, look && face(look), h('span', {}, highlighted(name, needle)));
}

export interface Recap {
  scene: Scene;
  chapter?: string;
  lead?: string;
  choice?: string;
  reply?: { speaker?: string; line: string };
  past: ChapterLog[];
  history: Exchange[];
}

function update(news: Notice) {
  if (typeof news === 'string') return h('li', {}, news);
  if (news.kind === 'battle') return h('li', {}, findArt('silver'), news.text);
  const { id, source, stamp } = news.item;
  return h('li', { 'data-loot': id }, findArt(id), h('span', {}, source, ' · ', h('b', {}, BOONS[id]!.name)),
    stamp && h('span', {}, impression(stamp), STAMPS[stamp].name));
}

export function currentPage(w: World, { scene, chapter, lead, choice, reply }: Recap, recall?: () => void) {
  const { level, silver } = w.tale;
  return h('section', { class: 'current-page' },
    h('div', { class: 'chapter-print' },
      h('img', { src: `scenes/${scene.id}.webp`, alt: '' }),
      h('small', {}, chapter && chapter !== scene.name ? chapter : scene.place),
      h('h3', {}, scene.name),
      h('div', { class: 'journey-facts' }, h('span', {}, 'Level ', level), h('span', {}, findArt('silver'), silver, ' silver'),
        !w.tale.ending && w.has('seats') && h('span', {}, w.full ? 'Every seat taken' : `${w.seats} empty seats`))),
    lead && h('p', { class: 'lead' }, lead),
    choice && h('p', { class: 'answer' }, h('b', {}, 'You chose '), `“${choice}”`),
    reply && h('p', { class: 'last-line' }, reply.speaker && h('span', { class: 'attribution' },
      byline(reply.speaker), recall && h('button', { onclick: recall }, 'Earlier lines')), reply.line),
    w.recent.length > 0 && h('ul', { class: 'recent', 'aria-label': 'Recent changes' }, w.recent.map(update)));
}

const plain = (s: string) => s.normalize('NFD').replace(/\p{Mark}|['’]/gu, '').toLowerCase();

/** Map a match back to the original spelling, including accents and apostrophes. */
function highlighted(value: string, needle: string) {
  if (!needle) return value;
  const text = plain(value);
  if (!text.includes(needle)) return value;
  const offsets: { start: number; end: number }[] = [];
  for (const match of value.matchAll(/\P{Mark}\p{Mark}*/gu)) {
    const start = match.index!, end = start + match[0].length;
    for (let i = plain(match[0]).length; i > 0; i--) offsets.push({ start, end });
  }
  const parts: (string | HTMLElement)[] = [];
  let from = 0;
  for (let i = text.indexOf(needle); i !== -1; i = text.indexOf(needle, i + needle.length)) {
    const { start } = offsets[i]!, { end } = offsets[i + needle.length - 1]!;
    if (start < from) continue;
    parts.push(value.slice(from, start), h('mark', {}, value.slice(start, end)));
    from = end;
  }
  return [...parts, value.slice(from)];
}

const PAGE = 30;

/** Keep dialogue outside the DOM until the player opens the log, then show a page at a time. */
export function transcript(past: ChapterLog[], current?: Exchange[], reply?: Recap['reply']) {
  const chapters = past.map(({ id, history }) => ({ id, title: STORY.find(c => c.id === id)!.title, history }));
  if (current?.length) chapters.push({ id: 'current', title: 'This chapter', history: current });
  if (!chapters.length) return null;
  chapters.reverse();
  const rows = chapters.flatMap(({ id, title, history }) => history.toReversed().map(turn => ({
    id, title, turn, who: turn.speaker && voice(turn.speaker),
  })));
  const labels = new Map<string, string>();
  for (const { who, turn } of rows) {
    if (!who || !turn.speaker) continue;
    if (turn.speaker === who || !labels.has(who)) labels.set(who, nameOf(turn.speaker));
  }
  const active = reply?.speaker && voice(reply.speaker);
  if (active && active === reply?.speaker && labels.has(active)) labels.set(active, active);
  const names = [...labels.values()].sort();
  const list = h('ol', { 'aria-label': 'Earlier dialogue' });
  const chapter = h('select', { 'aria-label': 'Choose chapter' },
    h('option', { value: 'all' }, 'All chapters'),
    chapters.map(c => h('option', { value: c.id }, c.title)));
  const filter = h('select', { 'aria-label': 'Show dialogue' },
    h('option', { value: 'all' }, 'All dialogue'),
    rows.some(({ turn }) => turn.chosen) && h('option', { value: 'choices' }, 'Your choices'),
    names.map(name => h('option', { value: name }, name)));
  const query = h('input', { type: 'search', 'aria-label': 'Search dialogue', placeholder: 'Search dialogue', autocomplete: 'off' });
  query.onkeydown = e => {
    if (e.key === 'Escape' && query.value) {
      e.preventDefault();
      query.value = '';
      show();
    }
  };
  const total = h('small', { role: 'status' });
  const more = h('button', { hidden: true }, 'Read older lines');
  // A long journey may have hundreds of lines. Fold each one only on its first search.
  const index = new Map<Exchange, string>();
  let results = rows, shown = 0;
  function append() {
    const start = shown, needle = plain(query.value.trim());
    for (const { title, turn, id } of results.slice(start, start + PAGE)) {
      const heading = past.length > 0 && results[shown - 1]?.id !== id;
      list.append(h('li', { tabIndex: -1 },
        heading && h('h3', {}, title),
        turn.speaker && byline(turn.speaker, needle),
        turn.lines.map(line => h('p', {}, highlighted(line, needle))),
        turn.chosen && h('p', { class: 'answer' }, h('b', {}, 'You chose'), ' · ', highlighted(turn.chosen, needle)),
        turn.check && h('small', {}, highlighted(turn.check, needle))));
      shown++;
    }
    more.hidden = shown === results.length;
    if (start) list.querySelectorAll('li')[start]?.focus();
  }
  function show() {
    const key = filter.value, needle = plain(query.value.trim());
    results = rows.filter(({ id, turn, who }) => {
      if (chapter.value !== 'all' && chapter.value !== id) return false;
      if (key !== 'all' && (key === 'choices' ? !turn.chosen : !who || labels.get(who) !== key)) return false;
      if (!needle) return true;
      if (!index.has(turn)) index.set(turn, plain([turn.speaker, ...turn.lines, turn.chosen, turn.check].join(' ')));
      return index.get(turn)!.includes(needle);
    });
    total.textContent = results.length === 1 ? '1 match' : results.length
      ? results.length + ' matches · Most recent first' : 'No matches. Try a different word or filter.';
    list.replaceChildren();
    shown = 0;
    append();
  }
  more.onclick = append;
  filter.onchange = chapter.onchange = query.oninput = show;
  const summary = h('summary', {}, past.length ? 'Read back this journey' : 'Read back this chapter');
  const log = h('details', { class: 'chapter-log' }, summary,
    h('div', {}, chapters.length > 1 && chapter, filter, query, total), list, more);
  log.ontoggle = () => {
    if (!log.open) return;
    if (!total.textContent) show();
    if (!list.contains(document.activeElement)) summary.scrollIntoView({ block: 'start' });
  };
  const speaker = active && labels.get(active);
  const recall = speaker && rows.some(({ turn, who }) => who === active && turn.lines.some(line => line !== reply?.line)) ? () => {
    chapter.value = 'all';
    filter.value = speaker;
    query.value = '';
    show();
    log.open = true;
    const first = list.querySelector('li');
    first?.focus({ preventScroll: true });
    first?.scrollIntoView({ block: 'start' });
  } : undefined;
  return { log, recall };
}
